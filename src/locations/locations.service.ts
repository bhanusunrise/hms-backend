import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class LocationsService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  // 🔹 CREATE
  async create(name: string, description?: string) {
    const { data, error } = await this.supabase
      .from('locations')
      .insert([{ name, description }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  // 🔹 FETCH (WITH FILTERS + PAGINATION)
  async findAll(params: {
    q?: string;
    limit?: number;
    offset?: number;
    order_by?: string;
    order_dir?: 'asc' | 'desc';
  }) {
    const {
      q,
      limit = 50,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = params;

    let query = this.supabase
      .from('locations')
      .select('*', { count: 'exact' });

    // 🔍 SEARCH
    if (q) {
      query = query.ilike('name', `%${q}%`);
    }

    // 📊 ORDER
    query = query.order(order_by, { ascending: order_dir === 'asc' });

    // 📄 PAGINATION
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) throw new Error(error.message);

    return {
      data: data || [],
      count: count || 0,
    };
  }

  // 🔹 GET BY ID
  async findOne(id: number) {
    const { data, error } = await this.supabase
      .from('locations')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  // 🔹 UPDATE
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

  // 🔹 DELETE (SINGLE + BULK)
  async delete(payload: { id?: number; ids?: number[] }) {
    let ids: number[] = [];

    if (payload.id) ids = [payload.id];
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