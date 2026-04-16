import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ItemsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 COMMON SELECT (avoid repetition)
  private baseSelect = `
    id,
    name,
    category,
    status,
    barcode,
    unit_id,
    created_at,
    units (
      id,
      name,
      abbravation
    )
  `;

  // 🔹 CREATE ITEM
  async createItem(dto: any) {
    const { data, error } = await this.supabase
      .from('items')
      .insert(dto)
      .select(this.baseSelect);

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 FETCH ITEMS (WITH UNIT + BARCODE)
  async fetchItems(query: any) {
    const {
      q,
      barcode,
      limit = 10,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = query;

    let request = this.supabase
      .from('items')
      .select(this.baseSelect, { count: 'exact' });

    // 🔍 Search (name + category + barcode)
    if (q) {
      request = request.or(
        `name.ilike.%${q}%,category.ilike.%${q}%,barcode.ilike.%${q}%`
      );
    }

    // 🔎 Exact barcode search (important for scanners)
    if (barcode) {
      request = request.eq('barcode', barcode);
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

  // 🔹 GET SINGLE ITEM (WITH UNIT + BARCODE)
  async getItemById(id: number) {
    const { data, error } = await this.supabase
      .from('items')
      .select(this.baseSelect)
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 GET ITEM BY BARCODE (🔥 NEW - VERY IMPORTANT)
  async getItemByBarcode(barcode: string) {
    const { data, error } = await this.supabase
      .from('items')
      .select(this.baseSelect)
      .eq('barcode', barcode)
      .single();

    console.log('Fetched item by barcode:', data);


    if (error) throw new Error(error.message);

    
    return data;
  }

  // 🔹 UPDATE ITEM
  async updateItem(id: number, dto: any) {
    const { data, error } = await this.supabase
      .from('items')
      .update(dto)
      .eq('id', id)
      .select(this.baseSelect);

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