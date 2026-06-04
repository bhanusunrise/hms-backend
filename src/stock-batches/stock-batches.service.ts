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

  // 📤 SELL STOCK
  async sellStockFIFO(params: {
    item_id: number;
    location_id: number;
    quantity: number;
  }) {
    return this.reduceStockFIFO(params);
  }

// Fetch stock batches using barcode with optional location filter
async getStockByBarcode(barcode: string, location_id?: number) {
  // Find item by barcode
  const { data: item, error: itemError } = await this.supabase
    .from('items')
    .select('id')
    .eq('barcode', barcode)
    .single();

  if (itemError || !item) {
    throw new Error('Item not found for this barcode');
  }

  // Reuse batch fetching logic with correct parameter structure
  return this.getAvailableBatches({
    item_id: item.id,
    location_id,
  });
}

  // GROUP BY SELLING PRICE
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

  const groupedMap: Record<string, any> = {};

  for (const batch of data) {
    const priceKey = String(batch.selling_price);

    if (!groupedMap[priceKey]) {
      groupedMap[priceKey] = {
        selling_price: batch.selling_price,
        total_quantity: 0,
        batches: [],
      };
    }

    groupedMap[priceKey].batches.push(batch);
    groupedMap[priceKey].total_quantity += Number(
      batch.quantity_remaining || 0,
    );
  }

  const groupedBatches = Object.values(groupedMap).filter(
    (group: any) => group.total_quantity > 0,
  );

  console.log(
    'Grouped batches by selling price:',
    JSON.stringify(groupedBatches, null, 2),
  );

  return groupedBatches;
}


  // ✅ REDUCE STOCK FIFO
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

// Fetch available stock batches with optional search, sorting, and pagination
// Fetch available stock batches with search, sorting, and pagination
async getAvailableBatches(params: {
  item_id?: number;
  location_id?: number;
  q?: string;
  limit?: number;
  offset?: number;
  orderBy?: string;
  orderDir?: 'asc' | 'desc';
}) {
  const {
    item_id,
    location_id,
    q,
    limit = 10,
    offset = 0,
    orderBy = 'created_at',
    orderDir = 'asc',
  } = params;

  // Define allowed sortable columns to ensure safe queries
  const allowedOrderColumns = [
    'batch_id',
    'item_name',
    'location_name',
    'quantity_remaining',
    'purchase_price',
    'selling_price',
    'created_at',
  ];

  const safeOrderBy = allowedOrderColumns.includes(orderBy)
    ? orderBy
    : 'created_at';

  const safeOrderDir = orderDir === 'desc' ? 'desc' : 'asc';

  let query = this.supabase
    .from('stock_batches_view')
    .select('*', { count: 'exact' })
    .gt('quantity_remaining', 0);

  // Apply filtering
  if (item_id) query = query.eq('item_id', item_id);
  if (location_id) query = query.eq('location_id', location_id);

  // Apply search across relevant fields
  if (q) {
    query = query.or(
      `item_name.ilike.%${q}%,location_name.ilike.%${q}%`
    );
  }

  // Apply sorting
  query = query.order(safeOrderBy, {
    ascending: safeOrderDir === 'asc',
  });

  // Apply pagination
  query = query.range(offset, offset + limit - 1);

  const { data, count, error } = await query;

  if (error) throw new Error(error.message);

  // Return standardized response
  return {
    count: count || 0,
    data: data || [],
  };
}

async getBatchedItems(params: {
  q?: string;
  item_id?: number;
  location_id?: number;
  limit?: number;
  offset?: number;
  orderBy?: string;
  orderDir?: 'asc' | 'desc';
}) {
  const {
    q,
    item_id,
    location_id,
    limit = 10,
    offset = 0,
    orderBy = 'item_id',
    orderDir = 'asc',
  } = params;

  let query = this.supabase
    .from('stock_batches_view')
    .select('*')
    .gt('quantity_remaining', 0);

  if (item_id) {
    query = query.eq('item_id', item_id);
  }

  if (location_id) {
    query = query.eq('location_id', location_id);
  }

  if (q) {
    query = query.or(
      `item_name.ilike.%${q}%,location_name.ilike.%${q}%`,
    );
  }

  const { data, error } = await query;

  if (error) throw new Error(error.message);
  if (!data) {
    return {
      count: 0,
      data: [],
    };
  }

  const groupedMap: Record<string, any> = {};

  for (const batch of data) {
    const key = String(batch.item_id);

    if (!groupedMap[key]) {
      groupedMap[key] = {
        item_id: batch.item_id,
        item_name: batch.item_name,
        total_quantity: 0,
        batch_count: 0,
        batches: [],
      };
    }

    groupedMap[key].total_quantity += Number(batch.quantity_remaining || 0);
    groupedMap[key].batch_count += 1;
    groupedMap[key].batches.push(batch);
  }

  let groupedItems = Object.values(groupedMap).filter(
    (item: any) => item.total_quantity > 0,
  );

  const safeOrderDir = orderDir === 'desc' ? 'desc' : 'asc';

  groupedItems = groupedItems.sort((a: any, b: any) => {
    const aValue = a[orderBy] ?? '';
    const bValue = b[orderBy] ?? '';

    if (aValue < bValue) return safeOrderDir === 'asc' ? -1 : 1;
    if (aValue > bValue) return safeOrderDir === 'asc' ? 1 : -1;
    return 0;
  });

  const count = groupedItems.length;

  const paginatedData = groupedItems.slice(offset, offset + limit);

  return {
    count,
    data: paginatedData,
  };
}
}

