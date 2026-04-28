import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class UnitsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  /**
   * Creates a new unit record.
   */
  async createUnit(dto: any) {
    const { data, error } = await this.supabase
      .from('units')
      .insert(dto)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  /**
   * Retrieves units with optional search, sorting, and pagination.
   * Ensures safe sorting and preserves default behavior.
   */
  async fetchUnits(query: any) {
    const {
      q,
      limit = 10,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = query;

    /**
     * Defines allowed columns for sorting to prevent invalid queries.
     */
    const allowedSortColumns = ['id', 'name', 'abbravation', 'created_at'];
    const safeOrderBy = allowedSortColumns.includes(order_by)
      ? order_by
      : 'id';

    const safeOrderDir = order_dir === 'asc' ? 'asc' : 'desc';

    let request = this.supabase
      .from('units')
      .select('*', { count: 'exact' });

    /**
     * Applies case-insensitive search across relevant fields.
     */
    if (q) {
  const isNumber = !isNaN(Number(q));

  if (isNumber) {
    // Exact match for numeric id
    request = request.or(
      `id.eq.${Number(q)},name.ilike.%${q}%,abbravation.ilike.%${q}%,description.ilike.%${q}%`
    );
  } else {
    // Text search only
    request = request.or(
      `name.ilike.%${q}%,abbravation.ilike.%${q}%,description.ilike.%${q}%`
    );
  }
}

    /**
     * Applies sorting using validated column and direction.
     */
    request = request.order(safeOrderBy, {
      ascending: safeOrderDir === 'asc',
    });

    /**
     * Applies pagination using limit and offset.
     */
    const parsedLimit = Number(limit) || 10;
    const parsedOffset = Number(offset) || 0;

    request = request.range(
      parsedOffset,
      parsedOffset + parsedLimit - 1
    );

    const { data, error, count } = await request;

    if (error) throw new Error(error.message);

    return {
      count: count ?? 0,
      data: data ?? [],
    };
  }

  /**
   * Retrieves a single unit by its identifier.
   */
  async getUnitById(id: number) {
    const { data, error } = await this.supabase
      .from('units')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  /**
   * Updates a unit by its identifier.
   */
  async updateUnit(id: number, dto: any) {
    const { data, error } = await this.supabase
      .from('units')
      .update(dto)
      .eq('id', id)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  /**
   * Deletes one or multiple units.
   */
  async deleteUnit(body: any) {
    const { id, ids } = body;

    let request = this.supabase.from('units').delete();

    if (id) {
      request = request.eq('id', id);
    } else if (ids) {
      request = request.in('id', ids);
    } else {
      throw new Error('Provide id or ids');
    }

    const { error } = await request;

    if (error) throw new Error(error.message);

    return {
      message: 'Deleted successfully',
    };
  }
}