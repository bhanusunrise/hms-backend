import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class InventoryService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  /**
   * Insert a new inventory record or update the quantity if it already exists.
   */
  async upsert(item_id: number, location_id: number, quantity: number) {
    const { data: existing } = await this.supabase
      .from('inventory')
      .select('*')
      .eq('item_id', item_id)
      .eq('location_id', location_id)
      .maybeSingle();

    if (existing) {
      const { data, error } = await this.supabase
        .from('inventory')
        .update({ quantity: existing.quantity + quantity })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    }

    const { data, error } = await this.supabase
      .from('inventory')
      .insert([{ item_id, location_id, quantity }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Reduce inventory quantity while ensuring sufficient stock exists.
   */
  async reduce(item_id: number, location_id: number, quantity: number) {
    const { data: existing, error } = await this.supabase
      .from('inventory')
      .select('*')
      .eq('item_id', item_id)
      .eq('location_id', location_id)
      .single();

    if (error) throw new Error(error.message);

    if (existing.quantity < quantity) {
      throw new Error('Insufficient stock');
    }

    const { data, error: updateError } = await this.supabase
      .from('inventory')
      .update({ quantity: existing.quantity - quantity })
      .eq('id', existing.id)
      .select()
      .single();

    if (updateError) throw new Error(updateError.message);
    return data;
  }

/**
 * Retrieve inventory records with optional search, sorting, and pagination.
 * Uses a database view to enable search across item and location names.
 */
async findAll(params: {
  q?: string;
  limit?: number;
  offset?: number;
  orderBy?: string;
  orderDir?: 'asc' | 'desc';
}) {
  const {
    q,
    limit = 50,
    offset = 0,
    orderBy = 'id',
    orderDir = 'asc',
  } = params;

  /**
   * Define allowed columns for sorting to prevent invalid queries.
   */
  const allowedOrderFields = [
    'id',
    'quantity',
    'item_id',
    'location_id',
    'item_name',
    'location_name',
    'created_at',
  ];

  const safeOrderBy = allowedOrderFields.includes(orderBy)
    ? orderBy
    : 'id';

  let query = this.supabase
    .from('inventory_view')
    .select('*', { count: 'exact' });

  /**
   * Apply search across item name, location name, and numeric fields.
   */
  if (q) {
    const numeric = Number(q);
    const isNumber = !isNaN(numeric);

    let filters = `item_name.ilike.%${q}%,location_name.ilike.%${q}%`;

    if (isNumber) {
      filters += `,id.eq.${numeric},quantity.eq.${numeric}`;
    }

    query = query.or(filters);
  }

  /**
   * Apply sorting using validated column names.
   */
  query = query.order(safeOrderBy, {
    ascending: orderDir !== 'desc',
  });

  /**
   * Apply pagination using limit and offset.
   */
  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) throw new Error(error.message);

  return {
    count: count ?? 0,
    data: data ?? [],
  };
}
}