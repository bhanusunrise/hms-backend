import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class StockBatchesService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  // 📥 ADD STOCK (Create Batch)
  async addStockBatch(params: {
    item_id: number;
    location_id: number;
    quantity: number;
    purchase_price: number;
    selling_price: number;
    reference_type?: string;
    reference_id?: number;
  }) {
    const {
      item_id,
      location_id,
      quantity,
      purchase_price,
      selling_price,
      reference_type,
      reference_id,
    } = params;

    // 1. Insert batch
    const { data, error } = await this.supabase
      .from('stock_batches')
      .insert([
        {
          item_id,
          location_id,
          quantity_remaining: quantity,
          purchase_price,
          selling_price,
          reference_type,
          reference_id,
        },
      ])
      .select()
      .single();

    if (error) throw new Error(error.message);

    // 2. Update inventory
    await this.supabase.rpc('increment_inventory', {
      item_id_param: item_id,
      location_id_param: location_id,
      qty: quantity,
    });

    return data;
  }

  // 📤 SELL STOCK (FIFO)
  async sellStockFIFO(params: {
    item_id: number;
    location_id: number;
    quantity: number;
  }) {
    const { item_id, location_id, quantity } = params;

    let remaining = quantity;
    const usedBatches: any[] = [];

    // 1. Get batches in FIFO order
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

    // 2. Deduct from batches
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
        selling_price: batch.selling_price,
        purchase_price: batch.purchase_price,
      });

      remaining -= deductQty;
    }

    // 3. Check if enough stock
    if (remaining > 0) {
      throw new Error('Insufficient stock');
    }

    // 4. Update inventory
    await this.supabase.rpc('decrement_inventory', {
      item_id_param: item_id,
      location_id_param: location_id,
      qty: quantity,
    });

    return {
      success: true,
      used_batches: usedBatches,
    };
  }

  // 📊 GET AVAILABLE STOCK (for UI/cart)
  async getAvailableBatches(item_id: number, location_id: number) {
    const { data, error } = await this.supabase
      .from('stock_batches')
      .select('*')
      .eq('item_id', item_id)
      .eq('location_id', location_id)
      .gt('quantity_remaining', 0)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);

    return data;
  }
}