import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class LocationsService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  /**
   * Description: Create a new location.
   * Notes: Inserts a single record and returns the created row.
   */
  async create(name: string, description?: string) {
    const { data, error } = await this.supabase
      .from('locations')
      .insert([{ name, description }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Description: Fetch locations with search, sorting, and pagination.
   * Notes:
   * - Maintains backward compatibility with default values.
   * - Validates order_by against allowed columns.
   * - Uses case-insensitive search on name.
   * Params:
   *   - q: Search keyword
   *   - limit: Number of records (default 50)
   *   - offset: Pagination offset (default 0)
   *   - order_by: Column to sort (default id)
   *   - order_dir: Sorting direction (default desc)
   * Returns: Paginated result with total count
   */
  async findAll(params: {
    q?: string;
    limit?: number;
    offset?: number;
    order_by?: string;
    order_dir?: 'asc' | 'desc';
  }) {
    const allowedOrderBy = ['id', 'name', 'description', 'created_at'];

    const {
      q,
      limit = 50,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = params;

    const safeOrderBy = allowedOrderBy.includes(order_by || '')
      ? order_by!
      : 'id';

    let query = this.supabase
      .from('locations')
      .select('*', { count: 'exact' });

    /**
     * Description: Apply search filter.
     * Notes: Uses case-insensitive partial match on name.
     */
    if (q && q.trim() !== "") {
  const search = q.trim();
  const numeric = Number(search);
  const isNumber = !isNaN(numeric);

  let filters = `name.ilike.%${search}%,description.ilike.%${search}%`;

  if (isNumber) {
    filters += `,id.eq.${numeric}`;
  }

  query = query.or(filters);
}

    /**
     * Description: Apply sorting.
     */
    query = query.order(safeOrderBy, {
      ascending: order_dir === 'asc',
    });

    /**
     * Description: Apply pagination.
     */
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) throw new Error(error.message);

    return {
      count: count || 0,
      data: data || [],
    };
  }

  /**
   * Description: Fetch a single location by ID.
   */
  async findOne(id: number) {
    const { data, error } = await this.supabase
      .from('locations')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Description: Update a location.
   * Notes: Only provided fields will be updated.
   */
  async update(
    id: number,
    payload: { name?: string; description?: string | null },
  ) {
    const { data, error } = await this.supabase
      .from('locations')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  /**
   * Description: Delete one or multiple locations.
   * Notes:
   * - Supports both single and bulk deletion.
   * - Throws error if no identifiers are provided.
   * Returns: Deleted IDs and count
   */
  async delete(payload: { id?: number; ids?: number[] }) {
    let ids: number[] = [];

    if (payload.id !== undefined) ids = [payload.id];
    if (payload.ids) ids = payload.ids;

    if (!ids.length) {
      throw new Error('No id(s) provided for deletion');
    }

    const { error } = await this.supabase
      .from('locations')
      .delete()
      .in('id', ids);

    if (error) throw new Error(error.message);

    return {
      message: 'Locations deleted successfully',
      deletedIds: ids,
      deletedCount: ids.length,
    };
  }
}