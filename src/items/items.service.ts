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

  /**
 * Description: Retrieve items using a database view with search, sorting, and pagination.
 * Notes:
 * - Supports search on item name, category, barcode, and unit name.
 * - Uses safe sorting validation.
 * - Fully backward compatible.
 * Returns: { count, data }
 */
async fetchItems(query: any) {
  const {
    q,
    barcode,
    limit = 10,
    offset = 0,
    order_by = 'id',
    order_dir = 'desc',
  } = query;

  /**
   * Description: Define allowed columns for sorting.
   */
  const allowedOrderFields = [
    'id',
    'name',
    'category',
    'status',
    'barcode',
    'unit_id',
    'unit_name',
    'created_at',
  ];

  const safeOrderBy = allowedOrderFields.includes(order_by)
    ? order_by
    : 'id';

  const safeOrderDir = order_dir === 'asc' ? 'asc' : 'desc';

  /**
   * Description: Base query using items_view.
   */
  let request = this.supabase
    .from('items_view')
    .select('*', { count: 'exact' });

  /**
   * Description: Apply search across item and unit fields.
   */
  if (q) {
    const numeric = Number(q);
    const isNumber = !isNaN(numeric);

    let filters = `
      name.ilike.%${q}%,
      category.ilike.%${q}%,
      barcode.ilike.%${q}%,
      unit_name.ilike.%${q}%
    `;

    if (isNumber) {
      filters += `,id.eq.${numeric},unit_id.eq.${numeric}`;
    }

    request = request.or(filters);
  }

  /**
   * Description: Apply exact barcode filtering.
   */
  if (barcode) {
    request = request.eq('barcode', barcode);
  }

  /**
   * Description: Apply sorting.
   */
  request = request.order(safeOrderBy, {
    ascending: safeOrderDir === 'asc',
  });

  /**
   * Description: Apply pagination.
   */
  request = request.range(offset, offset + limit - 1);

  const { data, error, count } = await request;

  if (error) throw new Error(error.message);

  return {
    count: count ?? 0,
    data: data ?? [],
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