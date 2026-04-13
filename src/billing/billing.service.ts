import { Injectable, Inject } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto/create-sale.dto';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class BillingService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  // ✅ CREATE SALE (FULL PAYMENT ONLY)
  async createSale(dto: CreateSaleDto) {
    let total = 0;
    const saleItems: any[] = [];

    // 🔹 1. Calculate totals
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

    // 🔹 2. Create sale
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

    // 🔹 3. Insert sale items
    const itemsToInsert = saleItems.map((item) => ({
      ...item,
      sale_id: sale.id,
    }));

    const { error: itemsError } = await this.supabase
      .from('sale_items')
      .insert(itemsToInsert);

    if (itemsError) throw new Error(itemsError.message);

    // 🔹 4. Reduce stock
    for (const item of dto.items) {
      await this.supabase.rpc('decrease_stock_batch', {
        batch_id: item.stock_batch_id,
        qty: item.quantity,
      });
    }

    // 🔥 5. CREATE TRANSACTION (FULL PAYMENT)
    const { error: txError } = await this.supabase
      .from('transactions')
      .insert({
        to_account_id: dto.account_id || null, // 💰 where money goes (cash/bank)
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

  // ✅ GET ALL SALES
  async getSales() {
    const { data, error } = await this.supabase
      .from('sales')
      .select(`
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
      `)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return data;
  }

  // ✅ GET SINGLE SALE
  async getSaleById(id: number) {
    const { data, error } = await this.supabase
      .from('sales')
      .select(`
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
      `)
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // ✅ DELETE SALE (⚠️ optional: also reverse transaction in future)
  async deleteSale(id: number) {
    const { error } = await this.supabase
      .from('sales')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);

    return { message: 'Sale deleted successfully' };
  }

  // 🔥 GET SALE TRANSACTIONS
  async getSaleTransactions(saleId: number) {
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
      .eq('reference_type', 'sale')
      .eq('reference_id', saleId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return data;
  }
}