import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SuppliersService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 CREATE
  async createSupplier(dto: any) {
    const { data, error } = await this.supabase
      .from('suppliers')
      .insert(dto)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 FETCH (with search + pagination)
  async fetchSuppliers(query: any) {
    const {
      q,
      limit = 10,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = query;

    let request = this.supabase
      .from('suppliers')
      .select('*', { count: 'exact' });

    // 🔍 Search
    if (q) {
      request = request.or(
        `name.ilike.%${q}%,email.ilike.%${q}%`
      );
    }

    // 📊 Sorting
    request = request.order(order_by, {
      ascending: order_dir === 'asc',
    });

    // 📦 Pagination
    request = request.range(offset, offset + limit - 1);

    const { data, error, count } = await request;

    if (error) throw new Error(error.message);

    return {
      count,
      data,
    };
  }

  // 🔹 GET ONE
  async getSupplierById(id: number) {
    const { data, error } = await this.supabase
      .from('suppliers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 UPDATE
  async updateSupplier(id: number, dto: any) {
    const { data, error } = await this.supabase
      .from('suppliers')
      .update(dto)
      .eq('id', id)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 DELETE (single / multiple)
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