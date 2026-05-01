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

 /**
 * Create a new supplier order.
 * This process includes:
 * - Resolving item identifiers (item_id or barcode)
 * - Calculating total amount
 * - Inserting the order
 * - Inserting related order items
 */
async createSupplierOrder(dto: any) {
  const { supplier_id, ordered_data, expected_date, items } = dto;

  /**
   * Calculate total amount based on items.
   */
  let total_amount = 0;

  const orderItems: Array<{
    supplier_order_id: number;
    item_id: number;
    unit_price: number;
    quantity: number;
  }> = [];

  /**
   * Prepare items and calculate total.
   */
  for (const item of items) {
    const resolvedItemId = await this.resolveItemId(item);

    const unitPrice = Number(item.unit_price) || 0;
    const quantity = Number(item.quantity) || 0;

    const subtotal = unitPrice * quantity;
    total_amount += subtotal;

    orderItems.push({
      supplier_order_id: 0, // temporary placeholder
      item_id: resolvedItemId,
      unit_price: unitPrice,
      quantity,
    });
  }

  /**
   * Insert supplier order with calculated total amount.
   */
  const { data: order, error: orderError } = await this.supabase
    .from('supplier_orders')
    .insert({
      supplier_id,
      ordered_data,
      expected_date,
      total_amount, // 🔥 FIXED: now stored correctly
      status: 'pending',
    })
    .select()
    .single();

  if (orderError) throw new Error(orderError.message);

  /**
   * Assign correct order ID to items.
   */
  const itemsToInsert = orderItems.map((item) => ({
    ...item,
    supplier_order_id: order.id,
  }));

  /**
   * Insert order items.
   */
  const { error: itemsError } = await this.supabase
    .from('supplier_order_items')
    .insert(itemsToInsert);

  if (itemsError) throw new Error(itemsError.message);

  return order;
}

 /**
 * Update an existing supplier order.
 * This replaces order fields and optionally its items.
 */
async updateSupplierOrder(id: number, dto: any) {
  const { items, ...rest } = dto;

  /**
   * Recalculate total amount if items are provided.
   */
  let total_amount: number | undefined = undefined;

  if (items && items.length > 0) {
    total_amount = items.reduce((sum: number, item: any) => {
      const unitPrice = Number(item.unit_price) || 0;
      const quantity = Number(item.quantity) || 0;
      return sum + unitPrice * quantity;
    }, 0);
  }

  /**
   * Update order fields (including total if recalculated).
   */
  const { error: orderError } = await this.supabase
    .from('supplier_orders')
    .update({
      ...rest,
      ...(total_amount !== undefined && { total_amount }),
    })
    .eq('id', id);

  if (orderError) throw new Error(orderError.message);

  /**
   * Replace items only if valid items array is provided.
   */
  if (items && items.length > 0) {
    /**
     * Delete existing items.
     */
    const { error: deleteError } = await this.supabase
      .from('supplier_order_items')
      .delete()
      .eq('supplier_order_id', id);

    if (deleteError) throw new Error(deleteError.message);

    const newItems: Array<{
      supplier_order_id: number;
      item_id: number;
      unit_price: number;
      quantity: number;
    }> = [];

    for (const item of items) {
      const resolvedItemId = await this.resolveItemId(item);

      newItems.push({
        supplier_order_id: id,
        item_id: resolvedItemId,
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
      });
    }

    /**
     * Insert updated items.
     */
    const { error: insertError } = await this.supabase
      .from('supplier_order_items')
      .insert(newItems);

    if (insertError) throw new Error(insertError.message);
  }

  return { success: true };
}

  // 🔹 FETCH ORDERS
/**
 * Retrieve supplier orders with optional search, sorting, and pagination.
 * Default behavior remains unchanged if no query parameters are provided.
 */
async fetchSupplierOrders(params?: {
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
    order_by = 'created_at',
    order_dir = 'desc',
  } = params || {};

  /**
   * Define allowed columns for sorting to prevent invalid queries.
   */
  const allowedOrderColumns = [
    'id',
    'supplier_id',
    'status',
    'total_amount',
    'created_at',
  ];

  const safeOrderBy = allowedOrderColumns.includes(order_by)
    ? order_by
    : 'created_at';

  let query = this.supabase
    .from('supplier_orders_view')
    .select(
      `
      id,
      supplier_id,
      supplier_name,
      ordered_data,
      expected_date,
      status,
      total_amount,
      created_at
    `,
      { count: 'exact' },
    );

  /**
   * Apply search filtering across supported fields.
   * Only top-level columns are used for compatibility with PostgREST.
   */
  if (q) {
    const numeric = Number(q);
    const isNumber = !isNaN(numeric);

    let filters = `status.ilike.%${q}%,supplier_name.ilike.%${q}%`;

    if (isNumber) {
      filters += `,id.eq.${numeric},total_amount.eq.${numeric}`;
    }

    query = query.or(filters);
  }

  /**
   * Apply sorting.
   */
  query = query.order(safeOrderBy, {
    ascending: order_dir === 'asc',
  });

  /**
   * Apply pagination.
   */
  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) throw new Error(error.message);

  return {
    count: count || 0,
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

/**
 * Record a payment for a supplier order.
 * This process includes:
 * - Fetching order total
 * - Calculating already paid amount from transactions
 * - Validating payment
 * - Inserting transaction
 * - Updating order status
 */
async paySupplierOrder(
  orderId: number,
  account_id: number,
  amount: number,
) {
  /**
   * Get order total.
   */
  const { data: order, error: orderError } = await this.supabase
    .from('supplier_orders')
    .select('id, total_amount')
    .eq('id', orderId)
    .single();

  if (orderError) throw new Error(orderError.message);

  /**
   * Get all payments.
   */
  const { data: payments, error: paymentsError } = await this.supabase
    .from('transactions')
    .select('amount')
    .eq('reference_type', 'supplier_order')
    .eq('reference_id', orderId)
    .eq('type', 'supplier_purchase');

  if (paymentsError) throw new Error(paymentsError.message);

  const alreadyPaid =
    payments?.reduce(
      (sum: number, p: any) => sum + Number(p.amount),
      0,
    ) || 0;

  const newTotalPaid = alreadyPaid + amount;

  /**
   * Validate.
   */
  if (newTotalPaid > Number(order.total_amount)) {
    throw new Error('Payment exceeds total amount');
  }

  /**
   * Insert transaction.
   */
  const { error: txError } = await this.supabase
    .from('transactions')
    .insert({
      from_account_id: account_id,
      to_account_id: null,
      amount,
      type: 'supplier_purchase',
      reference_type: 'supplier_order',
      reference_id: orderId,
      description: `Payment for supplier order #${orderId}`,
    });

  if (txError) throw new Error(txError.message);

  /**
   * Determine status.
   */
  const isPaid = newTotalPaid >= Number(order.total_amount);

  const newStatus = isPaid ? 'paid' : 'pending';

  /**
   * 🔥 IMPORTANT: Update status in supplier_orders table
   */
  const { error: updateError } = await this.supabase
    .from('supplier_orders')
    .update({ status: newStatus })
    .eq('id', orderId);

  if (updateError) throw new Error(updateError.message);

  const remaining = Number(order.total_amount) - newTotalPaid;

  return {
    success: true,
    paid: amount,
    total_paid: newTotalPaid,
    remaining,
    status: newStatus,
  };
}
 /**
 * Retrieve all payments related to a supplier order.
 * Payments are derived from transactions using reference fields.
 */
async getSupplierOrderPayments(orderId: number) {
  const { data, error } = await this.supabase
    .from('transactions')
    .select(
      `
      id,
      amount,
      created_at,
      accounts:from_account_id (
        id,
        name
      )
    `,
    )
    .eq('reference_type', 'supplier_order')
    .eq('reference_id', orderId)
    .eq('type', 'supplier_purchase')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  /**
   * Return data as-is to preserve existing frontend compatibility.
   */
  return data;
  }
}