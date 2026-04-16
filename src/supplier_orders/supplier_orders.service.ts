import { Injectable, Inject } from '@nestjs/common';

@Injectable()
export class SupplierOrdersService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔥 Resolve item_id from either item_id OR barcode
  private async resolveItemId(item: any): Promise<number> {
    if (item.item_id) return item.item_id;

    if (item.barcode) {
      const { data, error } = await this.supabase
        .from('items')
        .select('id')
        .eq('barcode', item.barcode)
        .single();

      if (error || !data) {
        throw new Error(`Item not found for barcode: ${item.barcode}`);
      }

      return data.id;
    }

    throw new Error('Either item_id or barcode must be provided');
  }

  // 🔹 CREATE ORDER
  async createSupplierOrder(dto: any) {
    const { supplier_id, ordered_data, expected_date, items } = dto;

    // 🔸 Create order
    const { data: order, error: orderError } = await this.supabase
      .from('supplier_orders')
      .insert({
        supplier_id,
        ordered_data,
        expected_date,
        status: 'pending',
      })
      .select()
      .single();

    if (orderError) throw new Error(orderError.message);

    const orderItems: Array<{
      supplier_order_id: number;
      item_id: number;
      unit_price: any;
      quantity: any;
    }> = [];

    // 🔥 Correct loop usage
    for (const item of items) {
      const resolvedItemId = await this.resolveItemId(item);

      orderItems.push({
        supplier_order_id: order.id,
        item_id: resolvedItemId,
        unit_price: item.unit_price,
        quantity: item.quantity,
      });
    }

    // 🔸 Insert items
    const { error: itemsError } = await this.supabase
      .from('supplier_order_items')
      .insert(orderItems);

    if (itemsError) throw new Error(itemsError.message);

    return order;
  }

  // 🔹 UPDATE ORDER
  async updateSupplierOrder(id: number, dto: any) {
    const { items, ...rest } = dto;

    // 🔸 Update order fields
    const { error: orderError } = await this.supabase
      .from('supplier_orders')
      .update(rest)
      .eq('id', id);

    if (orderError) throw new Error(orderError.message);

    // 🔸 Replace items if provided
    if (items) {
      // delete old
      const { error: deleteError } = await this.supabase
        .from('supplier_order_items')
        .delete()
        .eq('supplier_order_id', id);

      if (deleteError) throw new Error(deleteError.message);

      const newItems: Array<{
        supplier_order_id: number;
        item_id: number;
        unit_price: any;
        quantity: any;
      }> = [];

      for (const item of items) {
        const resolvedItemId = await this.resolveItemId(item);

        newItems.push({
          supplier_order_id: id,
          item_id: resolvedItemId,
          unit_price: item.unit_price,
          quantity: item.quantity,
        });
      }

      const { error: insertError } = await this.supabase
        .from('supplier_order_items')
        .insert(newItems);

      if (insertError) throw new Error(insertError.message);
    }

    return { success: true };
  }

  // 🔹 FETCH ORDERS
  async fetchSupplierOrders(query: any) {
    const {
      q,
      limit = 10,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = query;

    let request = this.supabase
      .from('supplier_orders')
      .select(
        `
        id,
        supplier_id,
        ordered_data,
        expected_date,
        status,
        created_at,
        suppliers (
          id,
          name
        )
      `,
        { count: 'exact' },
      );

    if (q) {
      request = request.or(`status.ilike.%${q}%`);
    }

    request = request.order(order_by, {
      ascending: order_dir === 'asc',
    });

    request = request.range(offset, offset + limit - 1);

    const { data, error, count } = await request;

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
      .select(
        `
        id,
        supplier_id,
        ordered_data,
        expected_date,
        status,
        created_at,
        suppliers (
          id,
          name
        ),
        supplier_order_items (
          id,
          item_id,
          unit_price,
          quantity,
          items (
            id,
            name,
            barcode
          )
        )
      `,
      )
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 DELETE ORDER
  async deleteSupplierOrder(id: number) {
    const { error } = await this.supabase
      .from('supplier_orders')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);

    return {
      message: 'Deleted successfully',
    };
  }

  // 🔹 PAY ORDER
  async paySupplierOrder(
    orderId: number,
    account_id: number,
    amount: number,
  ) {
    // 🔸 get order
    const { data: order, error: orderError } = await this.supabase
      .from('supplier_orders')
      .select('id, total_amount, paid_amount')
      .eq('id', orderId)
      .single();

    if (orderError) throw new Error(orderError.message);

    const newPaid = (order.paid_amount || 0) + amount;

    if (newPaid > order.total_amount) {
      throw new Error('Payment exceeds total amount');
    }

    // 🔸 insert transaction
    const { error: txError } = await this.supabase
      .from('transactions')
      .insert({
        supplier_order_id: orderId,
        account_id,
        amount,
        type: 'debit',
      });

    if (txError) throw new Error(txError.message);

    // 🔸 update order
    const status =
      newPaid === order.total_amount ? 'paid' : 'partial';

    const { error: updateError } = await this.supabase
      .from('supplier_orders')
      .update({
        paid_amount: newPaid,
        status,
      })
      .eq('id', orderId);

    if (updateError) throw new Error(updateError.message);

    return { success: true };
  }

  // 🔹 GET PAYMENTS
  async getSupplierOrderPayments(orderId: number) {
    const { data, error } = await this.supabase
      .from('transactions')
      .select(
        `
        id,
        amount,
        created_at,
        accounts (
          id,
          name
        )
      `,
      )
      .eq('supplier_order_id', orderId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return data;
  }
}