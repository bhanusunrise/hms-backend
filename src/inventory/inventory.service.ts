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
 * Returns data in a consistent { count, data } format.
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
  const allowedOrderFields = ['id', 'quantity', 'item_id', 'location_id'];
  const safeOrderBy = allowedOrderFields.includes(orderBy)
    ? orderBy
    : 'id';

  let query = this.supabase
    .from('inventory')
    .select(
      `
      id,
      quantity,
      item_id,
      location_id,
      items!inner ( id, name ),
      locations!inner ( id, name )
    `,
      { count: 'exact' },
    );

  /**
   * Apply case-insensitive search on related item and location names.
   * Uses foreign table filtering syntax supported by PostgREST.
   */
  if (q) {
    query = query.or(
      `items.name.ilike.%${q}%,locations.name.ilike.%${q}%`,
      { foreignTable: undefined } // important: let Supabase resolve joins
    );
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