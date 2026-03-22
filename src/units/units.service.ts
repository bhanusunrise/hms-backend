import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class UnitsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 CREATE UNIT
  async createUnit(dto: any) {
    const { data, error } = await this.supabase
      .from('units')
      .insert(dto)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 FETCH UNITS (with search + pagination + sorting)
  async fetchUnits(query: any) {
    const {
      q,
      limit = 10,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = query;

    let request = this.supabase
      .from('units')
      .select('*', { count: 'exact' });

    // 🔍 Search
    if (q) {
      request = request.or(
        `name.ilike.%${q}%,abbravation.ilike.%${q}%`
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

  // 🔹 GET SINGLE UNIT
  async getUnitById(id: number) {
    const { data, error } = await this.supabase
      .from('units')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 UPDATE UNIT
  async updateUnit(id: number, dto: any) {
    const { data, error } = await this.supabase
      .from('units')
      .update(dto)
      .eq('id', id)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 DELETE UNIT (single or multiple)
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