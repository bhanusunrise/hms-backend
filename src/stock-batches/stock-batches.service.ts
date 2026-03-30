import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class StockBatchesService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  // 📥 ADD STOCK
  async addStockBatch(params: {
    item_id: number;
    location_id: number;
    quantity: number;
    purchase_price: number;
    selling_price: number;
    supplier_order_item_id?: number;
  }) {
    const {
      item_id,
      location_id,
      quantity,
      purchase_price,
      selling_price,
      supplier_order_item_id,
    } = params;

    const { data, error } = await this.supabase
      .from('stock_batches')
      .insert([
        {
          item_id,
          location_id,
          quantity_remaining: quantity,
          purchase_price,
          selling_price,
          supplier_order_item_id: supplier_order_item_id ?? null,
        },
      ])
      .select()
      .single();

    if (error) throw new Error(error.message);

    const { error: rpcError } = await this.supabase.rpc(
      'increment_inventory',
      {
        item_id_param: item_id,
        location_id_param: location_id,
        qty: quantity,
      },
    );

    if (rpcError) throw new Error(rpcError.message);

    return data;
  }

  // 📤 SELL STOCK (existing)
  async sellStockFIFO(params: {
    item_id: number;
    location_id: number;
    quantity: number;
  }) {
    return this.reduceStockFIFO(params); // reuse logic
  }

  // ✅ NEW: GROUP BY SELLING PRICE
  async getGroupedBatchesByPrice(
    item_id: number,
    location_id?: number,
  ) {
    let query = this.supabase
      .from('stock_batches')
      .select('*')
      .eq('item_id', item_id)
      .gt('quantity_remaining', 0)
      .order('created_at', { ascending: true });

    if (location_id) {
      query = query.eq('location_id', location_id);
    }

    const { data, error } = await query;

    if (error) throw new Error(error.message);

    if (!data) return [];

    // 🔥 Grouping logic
    const groupedMap: Record<string, any> = {};

    for (const batch of data) {
      const priceKey = batch.selling_price;

      if (!groupedMap[priceKey]) {
        groupedMap[priceKey] = {
          selling_price: priceKey,
          total_quantity: 0,
          batches: [],
        };
      }

      groupedMap[priceKey].batches.push(batch);
      groupedMap[priceKey].total_quantity += batch.quantity_remaining;
    }

    return Object.values(groupedMap);
  }

  // ✅ NEW: REDUCE STOCK FIFO (NO SALES LOGIC)
  async reduceStockFIFO(params: {
    item_id: number;
    location_id: number;
    quantity: number;
  }) {
    const { item_id, location_id, quantity } = params;

    let remaining = quantity;
    const usedBatches: any[] = [];

    const { data: batches, error } = await this.supabase
      .from('stock_batches')
      .select('*')
      .eq('item_id', item_id)
      .eq('location_id', location_id)
      .gt('quantity_remaining', 0)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);

    if (!batches || batches.length === 0) {
      throw new Error('No stock available');
    }

    for (const batch of batches) {
      if (remaining <= 0) break;

      const deductQty = Math.min(batch.quantity_remaining, remaining);

      const { error: updateError } = await this.supabase
        .from('stock_batches')
        .update({
          quantity_remaining: batch.quantity_remaining - deductQty,
        })
        .eq('id', batch.id);

      if (updateError) throw new Error(updateError.message);

      usedBatches.push({
        batch_id: batch.id,
        quantity: deductQty,
      });

      remaining -= deductQty;
    }

    if (remaining > 0) {
      throw new Error('Insufficient stock');
    }

    // ✅ Update inventory ONLY (no sales logic)
    const { error: rpcError } = await this.supabase.rpc(
      'decrement_inventory',
      {
        item_id_param: item_id,
        location_id_param: location_id,
        qty: quantity,
      },
    );

    if (rpcError) throw new Error(rpcError.message);

    return {
      success: true,
      used_batches: usedBatches,
    };
  }

  // Existing
  async getAvailableBatches(item_id?: number, location_id?: number) {
    let query = this.supabase
      .from('stock_batches')
      .select('*')
      .gt('quantity_remaining', 0)
      .order('created_at', { ascending: true });

    if (item_id) query = query.eq('item_id', item_id);
    if (location_id) query = query.eq('location_id', location_id);

    const { data, error } = await query;

    if (error) throw new Error(error.message);

    return data;
  }
}