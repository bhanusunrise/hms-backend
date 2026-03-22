import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ItemsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 CREATE ITEM
  async createItem(dto: any) {
    const { data, error } = await this.supabase
      .from('items')
      .insert(dto)
      .select(`
        id,
        name,
        category,
        status,
        unit_id,
        created_at,
        units (
          id,
          name,
          abbravation
        )
      `);

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 FETCH ITEMS (WITH UNIT NAME)
  async fetchItems(query: any) {
    const {
      q,
      limit = 10,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = query;

    let request = this.supabase
      .from('items')
      .select(
        `
        id,
        name,
        category,
        status,
        unit_id,
        created_at,
        units (
          id,
          name,
          abbravation
        )
      `,
        { count: 'exact' },
      );

    // 🔍 Search
    if (q) {
      request = request.or(
        `name.ilike.%${q}%,category.ilike.%${q}%`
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

  // 🔹 GET SINGLE ITEM (WITH UNIT)
  async getItemById(id: number) {
    const { data, error } = await this.supabase
      .from('items')
      .select(`
        id,
        name,
        category,
        status,
        unit_id,
        created_at,
        units (
          id,
          name,
          abbravation
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 UPDATE ITEM
  async updateItem(id: number, dto: any) {
    const { data, error } = await this.supabase
      .from('items')
      .update(dto)
      .eq('id', id)
      .select(`
        id,
        name,
        category,
        status,
        unit_id,
        created_at,
        units (
          id,
          name,
          abbravation
        )
      `);

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 DELETE ITEM
  async deleteItem(body: any) {
    const { id, ids } = body;

    let request = this.supabase.from('items').delete();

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