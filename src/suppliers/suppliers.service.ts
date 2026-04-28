import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SuppliersService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // Create a new supplier record
  async createSupplier(dto: any) {
    const { data, error } = await this.supabase
      .from('suppliers')
      .insert(dto)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // Fetch suppliers with optional search, sorting, and pagination
  async fetchSuppliers(query: any) {
    const {
      q,
      limit = 10,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = query;

    // Define allowed columns for sorting to prevent invalid queries
    const allowedColumns = [
      'id',
      'name',
      'email',
      'phone',
      'created_at',
    ];

    const safeOrderBy = allowedColumns.includes(order_by)
      ? order_by
      : 'id';

    const safeOrderDir = order_dir === 'asc' ? 'asc' : 'desc';

    let request = this.supabase
      .from('suppliers')
      .select('*', { count: 'exact' });

    // Apply search across text fields and numeric id when applicable
    if (q && q.trim()) {
      const search = q.trim();
      const isNumber = !isNaN(Number(search));

      const conditions = [
        `name.ilike.%${search}%`,
        `email.ilike.%${search}%`,
        `phone.ilike.%${search}%`,
        `address.ilike.%${search}%`,
      ];

      // Include exact match for id if the search value is numeric
      if (isNumber) {
        conditions.push(`id.eq.${Number(search)}`);
      }

      request = request.or(conditions.join(','));
    }

    // Apply sorting using validated column and direction
    request = request.order(safeOrderBy, {
      ascending: safeOrderDir === 'asc',
    });

    // Apply pagination using limit and offset
    request = request.range(offset, offset + limit - 1);

    const { data, error, count } = await request;

    if (error) throw new Error(error.message);

    return {
      count: count ?? 0,
      data: data ?? [],
    };
  }

  // Retrieve a single supplier by id
  async getSupplierById(id: number) {
    const { data, error } = await this.supabase
      .from('suppliers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // Update a supplier by id
  async updateSupplier(id: number, dto: any) {
    const { data, error } = await this.supabase
      .from('suppliers')
      .update(dto)
      .eq('id', id)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // Delete supplier(s) by single id or multiple ids
  async deleteSupplier(body: any) {
    const { id, ids } = body;

    let request = this.supabase.from('suppliers').delete();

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