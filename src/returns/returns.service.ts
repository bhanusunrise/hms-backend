import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { CreateReturnDto } from './dto/create-return.dto/create-return.dto';

@Injectable()
export class ReturnsService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  // 🔹 CREATE RETURN
  async createReturn(dto: CreateReturnDto, user: any) {
    const { items, account_id, customer_name, ...returnData } = dto;

    const status = user.role === 'admin' ? 'approved' : 'pending';

    const { data: returnRecord, error: returnError } =
      await this.supabase
        .from('returns')
        .insert([
          {
            ...returnData,
            user_id: user.id,
            status,
          },
        ])
        .select()
        .single();

    if (returnError) throw new Error(returnError.message);

    let totalAmount = 0;

    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error('Quantity must be greater than 0');
      }

      const subtotal = item.quantity * item.unit_price;
      totalAmount += subtotal;

      // 🔹 Validate sale_item
      if (item.sale_item_id) {
        const { data: saleItem, error } =
          await this.supabase
            .from('sale_items')
            .select('*')
            .eq('id', item.sale_item_id)
            .single();

        if (error) throw new Error(error.message);

        if (item.quantity > saleItem.quantity) {
          throw new Error(`Return quantity exceeds sold quantity`);
        }
      }

      const { error: itemError } = await this.supabase
        .from('return_items')
        .insert([
          {
            return_id: returnRecord.id,
            item_id: item.item_id,
            stock_batch_id: item.stock_batch_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            sale_item_id: item.sale_item_id,
            reason: item.reason,
          },
        ]);

      if (itemError) throw new Error(itemError.message);
    }

    await this.supabase
      .from('returns')
      .update({ total_amount: totalAmount })
      .eq('id', returnRecord.id);

    // 🔥 AUTO APPROVE (ADMIN)
    if (status === 'approved') {
      await this.applyStockUpdates(returnRecord.id);

      // 🔥 CREATE TRANSACTION
      await this.createReturnTransaction(
        returnRecord.id,
        totalAmount,
        account_id,
      );
    }

    return {
      success: true,
      return_id: returnRecord.id,
      total_amount: totalAmount,
      status,
    };
  }

  // 🔥 APPROVE RETURN
  async approveReturn(returnId: number) {
    const { data: returnData, error } = await this.supabase
      .from('returns')
      .select('*')
      .eq('id', returnId)
      .single();

    if (error) throw new Error(error.message);

    if (returnData.status === 'approved') {
      throw new Error('Return already approved');
    }

    await this.applyStockUpdates(returnId);

    await this.supabase
      .from('returns')
      .update({ status: 'approved' })
      .eq('id', returnId);

    // 🔥 CREATE TRANSACTION (ONE TIME ONLY)
    await this.createReturnTransaction(
      returnId,
      returnData.total_amount,
      returnData.account_id, // may be null
    );

    return { message: 'Return approved successfully' };
  }

  // 🔥 CREATE RETURN TRANSACTION (SAFE)
  private async createReturnTransaction(
    returnId: number,
    amount: number,
    accountId?: number,
  ) {
    // 🔒 CHECK EXISTING
    const { data: existing } = await this.supabase
      .from('transactions')
      .select('id')
      .eq('reference_type', 'sale_return')
      .eq('reference_id', returnId)
      .maybeSingle();

    if (existing) return; // 🚫 prevent duplicate

    const { error } = await this.supabase
      .from('transactions')
      .insert({
        from_account_id: accountId || 1, // 💸 money leaves
        to_account_id: null,
        amount: amount,
        type: 'sale_return',
        reference_type: 'sale_return',
        reference_id: returnId,
        description: `Refund for return #${returnId}`,
      });

    if (error) throw new Error(error.message);
  }

  // 🔥 APPLY STOCK
  private async applyStockUpdates(returnId: number) {
    const { data: items, error } = await this.supabase
      .from('return_items')
      .select('*')
      .eq('return_id', returnId);

    if (error) throw new Error(error.message);

    for (const item of items) {
      const { data: batch } = await this.supabase
        .from('stock_batches')
        .select('*')
        .eq('id', item.stock_batch_id)
        .single();

      await this.supabase
        .from('stock_batches')
        .update({
          quantity_remaining:
            batch.quantity_remaining + item.quantity,
        })
        .eq('id', batch.id);

      await this.supabase.rpc('increment_inventory', {
        item_id_param: item.item_id,
        location_id_param: batch.location_id,
        qty: item.quantity,
      });
    }
  }

  async deleteReturn(returnId: number) {
    const { error: itemError } = await this.supabase
      .from('return_items')
      .delete()
      .eq('return_id', returnId);

    if (itemError) throw new Error(itemError.message);

    const { error } = await this.supabase
      .from('returns')
      .delete()
      .eq('id', returnId);

    if (error) throw new Error(error.message);

    return { message: 'Return deleted successfully' };
  }

 // Retrieve all returns with support for search, sorting, and pagination.
// This method uses a database view to simplify querying and ensure consistency.
async getAllReturns(query?: {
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
  } = query || {};

  // Define allowed columns for safe sorting
  const allowedColumns = [
    'id',
    'created_at',
    'total_amount',
    'status',
    'user_name',
  ];

  const sortColumn = allowedColumns.includes(order_by)
    ? order_by
    : 'created_at';

  const sortDirection = order_dir === 'asc';

  let request = this.supabase
    .from('returns_view')
    .select('*', { count: 'exact' });

  // Apply search filtering if query is provided
  if (q && q.trim() !== '') {
    const search = q.trim();
    const numeric = Number(search);
    const isNumber = !isNaN(numeric);

    let filters = `status.ilike.%${search}%,reason.ilike.%${search}%,user_name.ilike.%${search}%`;

    if (isNumber) {
      filters += `,id.eq.${numeric},total_amount.eq.${numeric}`;
    }

    request = request.or(filters);
  }

  // Apply sorting
  request = request.order(sortColumn, { ascending: sortDirection });

  // Apply pagination
  request = request.range(offset, offset + limit - 1);

  const { data, error, count } = await request;

  if (error) throw new Error(error.message);

  return {
    count: count || 0,
    data: data || [],
  };
}

  async getReturnItems(return_id: number) {
    const { data, error } = await this.supabase
      .from('return_items')
      .select(`
        *,
        items(name),
        stock_batches(selling_price)
      `)
      .eq('return_id', return_id);

    if (error) throw new Error(error.message);
    return data;
  }

  // 🔥 GET RETURN TRANSACTIONS
async getReturnTransactions(returnId: number) {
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
    .eq('reference_type', 'sale_return')
    .eq('reference_id', returnId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return data;
}
}