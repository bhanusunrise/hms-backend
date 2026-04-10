import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SupplierOrdersService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 CREATE ORDER + ITEMS
async createSupplierOrder(dto: any) {
  const { supplier_id, ordered_data, expected_date, items, location_id } = dto;

  // 🔹 1. Calculate total amount
  const total_amount = items.reduce(
    (sum: number, item: any) =>
      sum + item.unit_price * item.quantity,
    0,
  );

  // 🔹 2. Create order
  const { data: order, error: orderError } = await this.supabase
    .from('supplier_orders')
    .insert({
      supplier_id,
      ordered_data,
      expected_date,
      total_amount,
      status: 'pending',
    })
    .select()
    .single();

  if (orderError) throw new Error(orderError.message);

  // 🔹 3. Insert order items
  const orderItems = items.map((item: any) => ({
    supplier_order_id: order.id,
    item_id: item.item_id,
    unit_price: item.unit_price,
    quantity: item.quantity,
  }));

  const { data: insertedItems, error: itemsError } =
    await this.supabase
      .from('supplier_order_items')
      .insert(orderItems)
      .select();

  if (itemsError) throw new Error(itemsError.message);

  // 🔹 4. Create stock batches
  for (const item of insertedItems) {
    await this.supabase.from('stock_batches').insert({
      item_id: item.item_id,
      location_id,
      purchase_price: item.unit_price,
      selling_price: item.unit_price, // ⚠️ can change later
      quantity_remaining: item.quantity,
      supplier_order_item_id: item.id,
    });

    // 🔹 Update inventory
    await this.supabase.rpc('increment_inventory', {
      item_id_param: item.item_id,
      location_id_param: location_id,
      qty: item.quantity,
    });
  }

  return {
    message: 'Order created successfully',
    order_id: order.id,
  };
}

  // 🔹 UPDATE ORDER + ITEMS
  async updateSupplierOrder(id: number, dto: any) {
    const { supplier_id, ordered_data, expected_date, items } = dto;

    // 1. Update order
    const { error: orderError } = await this.supabase
      .from('supplier_orders')
      .update({
        supplier_id,
        ordered_data,
        expected_date,
      })
      .eq('id', id);

    if (orderError) throw new Error(orderError.message);

    // 2. Delete existing items
    const { error: deleteError } = await this.supabase
      .from('supplier_order_items')
      .delete()
      .eq('supplier_order_id', id);

    if (deleteError) throw new Error(deleteError.message);

    // 3. Insert new items
    const orderItems = items.map((item: any) => ({
      supplier_order_id: id,
      item_id: item.item_id,
      unit_price: item.unit_price,
      quantity: item.quantity,
    }));

    const { error: itemsError } = await this.supabase
      .from('supplier_order_items')
      .insert(orderItems);

    if (itemsError) throw new Error(itemsError.message);

    return { message: 'Order updated successfully' };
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
  total_amount,
  status,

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
  total_amount,
  status,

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

  // 🔹 DELETE ORDER
  async deleteSupplierOrder(id: number) {
    await this.supabase
      .from('supplier_order_items')
      .delete()
      .eq('supplier_order_id', id);

    const { error } = await this.supabase
      .from('supplier_orders')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);

    return { message: 'Deleted successfully' };
  }

 async paySupplierOrder(
  orderId: number,
  account_id: number,
  amount: number,
) {
  // 🔹 1. Get order
  const { data: order, error } = await this.supabase
    .from('supplier_orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (error) throw new Error(error.message);
  if (!order) throw new Error('Order not found');

  // 🔹 2. Validate amount
  if (!amount || amount <= 0) {
    throw new Error('Invalid payment amount');
  }

  // 🔹 3. Get previous payments
  const { data: payments } = await this.supabase
    .from('transactions')
    .select('amount')
    .eq('reference_type', 'supplier_order')
    .eq('reference_id', orderId);

  const totalPaid =
    payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;

  const remaining = order.total_amount - totalPaid;

  // 🔥 IMPORTANT VALIDATION
  if (remaining <= 0) {
    throw new Error('Order already fully paid');
  }

  if (amount > remaining) {
    throw new Error(`Payment exceeds remaining balance (${remaining})`);
  }

  // 🔹 4. Insert transaction (PARTIAL)
  const { error: txError } = await this.supabase
    .from('transactions')
    .insert({
      from_account_id: account_id,
      amount, // ✅ FIXED
      type: 'supplier_purchase',
      reference_type: 'supplier_order',
      reference_id: order.id,
      description: `Payment for supplier order #${order.id}`,
    });

  if (txError) throw new Error(txError.message);

  // 🔹 5. Update status if fully paid
  const newRemaining = remaining - amount;

  if (newRemaining === 0) {
    await this.supabase
      .from('supplier_orders')
      .update({ status: 'paid' })
      .eq('id', orderId);
  }

  return {
    message: 'Payment recorded successfully',
    remaining: newRemaining,
  };
}
async getSupplierOrderPayments(orderId: number) {
  const { data, error } = await this.supabase
    .from('transactions')
    .select(`
      id,
      amount,
      created_at,
      from_account_id,

      accounts:from_account_id (
        id,
        name,
        type
      )
    `)
    .eq('reference_type', 'supplier_order')
    .eq('reference_id', orderId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return data;
}
}