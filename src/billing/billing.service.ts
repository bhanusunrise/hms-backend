import { Injectable, Inject } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto/create-sale.dto';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class BillingService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  /**
   * Create a sale with full payment.
   * This process includes:
   * - Calculating totals
   * - Inserting sale and sale items
   * - Reducing stock
   * - Recording the payment transaction
   */
  async createSale(dto: CreateSaleDto) {
    let total = 0;
    const saleItems: any[] = [];

    // Calculate subtotal and total amount
    for (const item of dto.items) {
      const { data: batch, error } = await this.supabase
        .from('stock_batches')
        .select('selling_price')
        .eq('id', item.stock_batch_id)
        .single();

      if (error || !batch) {
        throw error || new Error('Stock batch not found');
      }

      const subtotal = item.quantity * batch.selling_price;
      total += subtotal;

      saleItems.push({
        stock_batch_id: item.stock_batch_id,
        quantity: item.quantity,
        subtotal,
      });
    }

    const discount = dto.discount || 0;
    const final_amount = total - discount;

    if (final_amount < 0) {
      throw new Error('Final amount cannot be negative');
    }

    // Insert sale record
    const { data: sale, error: saleError } = await this.supabase
      .from('sales')
      .insert({
        customer_name: dto.customer_name,
        user_id: dto.user_id,
        total_amount: total,
        discount,
        final_amount,
      })
      .select()
      .single();

    if (saleError) throw new Error(saleError.message);

    // Insert related sale items
    const itemsToInsert = saleItems.map((item) => ({
      ...item,
      sale_id: sale.id,
    }));

    const { error: itemsError } = await this.supabase
      .from('sale_items')
      .insert(itemsToInsert);

    if (itemsError) throw new Error(itemsError.message);

    // Reduce stock quantities using RPC
    for (const item of dto.items) {
      await this.supabase.rpc('decrease_stock_batch', {
        batch_id: item.stock_batch_id,
        qty: item.quantity,
      });
    }

    // Record transaction for full payment
    const { error: txError } = await this.supabase
      .from('transactions')
      .insert({
        to_account_id: dto.account_id || 1,
        from_account_id: null,
        amount: final_amount,
        type: 'sale',
        reference_type: 'sale',
        reference_id: sale.id,
        description: `Full payment received for sale #${sale.id}`,
      });

    if (txError) throw new Error(txError.message);

    return {
      success: true,
      sale,
      items: itemsToInsert,
      payment: {
        paid: final_amount,
        status: 'paid',
      },
    };
  }

  /**
   * Retrieve sales with optional search, sorting, and pagination.
   * Default behavior remains unchanged if no query parameters are provided.
   */
  async getSales(params?: {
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

    // Define allowed columns for sorting to prevent invalid queries
    const allowedOrderColumns = [
      'id',
      'customer_name',
      'total_amount',
      'discount',
      'final_amount',
      'created_at',
    ];

    const safeOrderBy = allowedOrderColumns.includes(order_by)
      ? order_by
      : 'created_at';

    let query = this.supabase
      .from('sales')
      .select(
        `
        *,
        sale_items (
          id,
          stock_batch_id,
          quantity,
          subtotal,
          stock_batches (
            selling_price,
            items ( id, name )
          )
        )
      `,
        { count: 'exact' },
      );

    /**
 * Apply search filtering across supported sales fields.
 * Only top-level columns are used to ensure compatibility with PostgREST.
 */
if (q) {
  const numeric = Number(q);
  const isNumber = !isNaN(numeric);

  let filters = `customer_name.ilike.%${q}%`;

  if (isNumber) {
    filters += `,id.eq.${numeric},total_amount.eq.${numeric},discount.eq.${numeric},final_amount.eq.${numeric}`;
  }

  query = query.or(filters);
}

    // Apply sorting
    query = query.order(safeOrderBy, {
      ascending: order_dir === 'asc',
    });

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) throw new Error(error.message);

    return {
      count: count || 0,
      data,
    };
  }

  /**
   * Retrieve a single sale by its identifier.
   */
  async getSaleById(id: number) {
    const { data, error } = await this.supabase
      .from('sales')
      .select(
        `
        *,
        sale_items (
          id,
          stock_batch_id,
          quantity,
          subtotal,
          stock_batches (
            selling_price,
            items ( id, name )
          )
        )
      `,
      )
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  /**
   * Delete a sale by its identifier.
   * Note: Transaction reversal can be added if required.
   */
  async deleteSale(id: number) {
    const { error } = await this.supabase
      .from('sales')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);

    return { message: 'Sale deleted successfully' };
  }

  /**
   * Retrieve all transactions associated with a specific sale.
   */
  async getSaleTransactions(saleId: number) {
    const { data, error } = await this.supabase
      .from('transactions')
      .select(
        `
        id,
        amount,
        created_at,
        to_account_id,
        accounts:to_account_id (
          id,
          name,
          type
        )
      `,
      )
      .eq('reference_type', 'sale')
      .eq('reference_id', saleId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return data;
  }
}