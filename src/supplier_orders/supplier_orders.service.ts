import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SupplierOrdersService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 CREATE ORDER + ITEMS
  async createSupplierOrder(dto: any) {
    const { supplier_id, ordered_data, expected_date, items } = dto;

    // 1. Create order
    const { data: order, error: orderError } = await this.supabase
      .from('supplier_orders')
      .insert({
        supplier_id,
        ordered_data,
        expected_date,
      })
      .select()
      .single();

    if (orderError) throw new Error(orderError.message);

    // 2. Insert items
    const orderItems = items.map((item: any) => ({
      supplier_order_id: order.id,
      item_id: item.item_id,
      unit_price: item.unit_price,
      quantity: item.quantity,
    }));

    const { error: itemsError } = await this.supabase
      .from('supplier_order_items')
      .insert(orderItems);

    if (itemsError) throw new Error(itemsError.message);

    return { message: 'Order created successfully', order_id: order.id };
  }

  // 🔹 FETCH ORDERS WITH FULL DETAILS
  async fetchSupplierOrders(query: any) {
    const {
      limit = 10,
      offset = 0,
      order_dir = 'desc',
    } = query;

    const { data, error, count } = await this.supabase
      .from('supplier_orders')
      .select(
        `
        id,
        created_at,
        ordered_data,
        expected_date,

        suppliers (
          id,
          name
        ),

        supplier_order_items (
          id,
          unit_price,
          quantity,

          items (
            id,
            name,
            units (
              id,
              name,
              abbravation
            )
          )
        )
      `,
        { count: 'exact' },
      )
      .order('id', { ascending: order_dir === 'asc' })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(error.message);

    return {
      count,
      data,
    };
  }

  // 🔹 GET SINGLE ORDER
  async getSupplierOrderById(id: number) {
    const { data, error } = await this.supabase
      .from('supplier_orders')
      .select(`
        id,
        created_at,
        ordered_data,
        expected_date,

        suppliers (
          id,
          name
        ),

        supplier_order_items (
          id,
          unit_price,
          quantity,

          items (
            id,
            name,
            units (
              id,
              name,
              abbravation
            )
          )
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 DELETE ORDER (cascade manually)
  async deleteSupplierOrder(id: number) {
    // delete items first
    await this.supabase
      .from('supplier_order_items')
      .delete()
      .eq('supplier_order_id', id);

    // delete order
    const { error } = await this.supabase
      .from('supplier_orders')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);

    return { message: 'Deleted successfully' };
  }
}