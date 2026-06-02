import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { CreateSupplierReturnDto } from './dto/create-supplier-return.dto/create-supplier-return.dto';

@Injectable()
export class SupplierReturnsService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  // 🔹 CREATE
  async createSupplierReturn(dto: CreateSupplierReturnDto, user: any) {
    const { items, ...data } = dto;

    const status = user.role === 'admin' ? 'approved' : 'pending';

    const { data: record, error } = await this.supabase
      .from('supplier_returns')
      .insert([
        {
          ...data,
          user_id: user.id,
          status,
        },
      ])
      .select()
      .single();

    if (error) throw new Error(error.message);

    let totalAmount = 0;

    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error('Quantity must be greater than 0');
      }

      const subtotal = item.quantity * item.unit_price;
      totalAmount += subtotal;

      // 🔹 validate supplier order item
      const { data: orderItem, error: orderError } =
        await this.supabase
          .from('supplier_order_items')
          .select('*')
          .eq('id', item.supplier_order_item_id)
          .single();

      if (orderError) throw new Error(orderError.message);

      if (item.quantity > orderItem.quantity) {
        throw new Error('Return quantity exceeds ordered quantity');
      }

      const { error: itemError } = await this.supabase
        .from('supplier_return_items')
        .insert([
          {
            supplier_return_id: record.id,
            supplier_order_item_id: item.supplier_order_item_id,
            item_id: item.item_id,
            stock_batch_id: item.stock_batch_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            reason: item.reason,
          },
        ]);

      if (itemError) throw new Error(itemError.message);
    }

    // 🔹 update total
    await this.supabase
      .from('supplier_returns')
      .update({ total_amount: totalAmount })
      .eq('id', record.id);

    // 🔥 auto approve
    if (status === 'approved') {
      await this.applyStockUpdates(record.id);
    }

    return {
      success: true,
      supplier_return_id: record.id,
      total_amount: totalAmount,
      status,
    };
  }

  // 🔥 APPROVE
async approveSupplierReturn(id: number) {
  // 🔹 1. Get return
  const { data, error } = await this.supabase
    .from('supplier_returns')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(error.message);

  if (data.status === 'approved') {
    throw new Error('Already approved');
  }

  // 🔹 2. Apply stock reversal
  await this.applyStockUpdates(id);

  // 🔹 3. Create transaction (💰 MONEY COMING BACK)
  const { error: txError } = await this.supabase
    .from('transactions')
    .insert({
      to_account_id: null, // optional if you have default cash account
      from_account_id: null, // supplier (optional future improvement)
      amount: data.total_amount,
      type: 'supplier_return',
      reference_type: 'supplier_return',
      reference_id: data.id,
      description: `Refund from supplier return #${data.id}`,
    });

  if (txError) throw new Error(txError.message);

  // 🔹 4. Update status
  await this.supabase
    .from('supplier_returns')
    .update({ status: 'approved' })
    .eq('id', id);

  return { message: 'Supplier return approved successfully' };
}

  // 🔥 DELETE
  async deleteSupplierReturn(id: number) {
    await this.supabase
      .from('supplier_return_items')
      .delete()
      .eq('supplier_return_id', id);

    const { error } = await this.supabase
      .from('supplier_returns')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);

    return { message: 'Supplier return deleted successfully' };
  }

  // 🔥 APPLY STOCK (REVERSE)
  private async applyStockUpdates(returnId: number) {
    const { data: items, error } = await this.supabase
      .from('supplier_return_items')
      .select('*')
      .eq('supplier_return_id', returnId);

    if (error) throw new Error(error.message);

    for (const item of items) {
      if (!item.stock_batch_id) continue;

      const { data: batch } = await this.supabase
        .from('stock_batches')
        .select('*')
        .eq('id', item.stock_batch_id)
        .single();

      // 🔻 reduce stock (supplier return = sending back)
      await this.supabase
        .from('stock_batches')
        .update({
          quantity_remaining:
            batch.quantity_remaining - item.quantity,
        })
        .eq('id', batch.id);

      // 🔻 reduce inventory
      await this.supabase.rpc('decrement_inventory', {
        item_id_param: item.item_id,
        location_id_param: batch.location_id,
        qty: item.quantity,
      });
    }
  }

  async fetchSupplierReturns(params?: {
  q?: string;
  limit?: number;
  offset?: number;
  order_by?: string;
  order_dir?: 'asc' | 'desc';
  status?: string;
}) {
  const {
    q,
    limit = 50,
    offset = 0,
    order_by = 'created_at',
    order_dir = 'desc',
    status
  } = params || {};

  /**
   * Define allowed columns for sorting to prevent invalid queries.
   */
  const allowedOrderColumns = [
    'id',
    'supplier_order_id',
    'supplier_id',
    'supplier_name',
    'total_amount',
    'created_at',
    'status',
  ];

  const safeOrderBy = allowedOrderColumns.includes(order_by)
    ? order_by
    : 'created_at';

  let query = this.supabase
    .from('supplier_returns_view')
    .select(
      `
      id,
      supplier_order_id,
      supplier_id,
      supplier_name,
      reason,
      total_amount,
      created_at,
      status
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

    let filters = `
      supplier_name.ilike.%${q}%,
      reason.ilike.%${q}%
    `;

    if (isNumber) {
      filters += `,id.eq.${numeric}`;
      filters += `,supplier_order_id.eq.${numeric}`;
      filters += `,supplier_id.eq.${numeric}`;
      filters += `,total_amount.eq.${numeric}`;
    }

    query = query.or(filters.replace(/\s+/g, ''));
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

  if (error) {
    throw new Error(error.message);
  }

  return {
    count: count || 0,
    data,
  };
}

  async getSupplierReturnItems(id: number) {
    const { data, error } = await this.supabase
      .from('supplier_return_items')
      .select(`
        *,
        items(name),
        stock_batches(selling_price)
      `)
      .eq('supplier_return_id', id);

    if (error) throw new Error(error.message);
    return data;
  }

  async getSupplierReturnTransactions(returnId: number) {
  const { data, error } = await this.supabase
    .from('transactions')
    .select(`
      id,
      amount,
      created_at,
      to_account_id,

      accounts:to_account_id (
        id,
        name,
        type
      )
    `)
    .eq('reference_type', 'supplier_return')
    .eq('reference_id', returnId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return data;
}

async refundSupplierReturn(
  id: number,
  payload: { amount: number; account_id?: number }
) {
  const { amount, account_id } = payload;

  if (!amount || amount <= 0) {
    throw new Error('Invalid refund amount');
  }

  // 🔹 1. Get supplier return
  const { data: returnData, error } = await this.supabase
    .from('supplier_returns')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !returnData) {
    throw new Error('Supplier return not found');
  }

  if (returnData.status !== 'approved') {
    throw new Error('Refund allowed only for approved returns');
  }

  // 🔹 2. Calculate already refunded amount
  const { data: existingTx } = await this.supabase
    .from('transactions')
    .select('amount')
    .eq('reference_type', 'supplier_return')
    .eq('reference_id', id);

  const refundedTotal =
    existingTx?.reduce((sum, tx) => sum + tx.amount, 0) || 0;

  const remaining = returnData.total_amount - refundedTotal;

  if (amount > remaining) {
    throw new Error('Refund exceeds remaining amount');
  }

  // 🔹 3. Create transaction (💰 money coming in)
  const { error: txError } = await this.supabase
    .from('transactions')
    .insert({
      to_account_id: account_id || 1, // 💰 money goes to (cash/bank)
      from_account_id: null,
      amount,
      type: 'supplier_return_refund',
      reference_type: 'supplier_return',
      reference_id: id,
      description: `Refund received for supplier return #${id}`,
    });

  if (txError) throw new Error(txError.message);

  return {
    message: 'Refund recorded successfully',
    refunded: amount,
    remaining: remaining - amount,
  };
}
}