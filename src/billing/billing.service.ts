import { Injectable } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto/create-sale.dto';
import { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

@Injectable()
export class BillingService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }

  // ✅ CREATE SALE
  async createSale(dto: CreateSaleDto) {
    let total = 0;

    const saleItems: any[] = [];

    // 🔥 Fetch batch prices dynamically
    for (const item of dto.items) {
      const { data: batch, error: batchError } = await this.supabase
        .from('stock_batches')
        .select('selling_price')
        .eq('id', item.stock_batch_id)
        .single();

      if (batchError || !batch) throw batchError || new Error('Batch not found');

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

    // 1. Insert Sale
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

    if (saleError) throw saleError;

    // 2. Insert Sale Items
    const itemsToInsert = saleItems.map((item) => ({
      ...item,
      sale_id: sale.id,
    }));

    const { error: itemsError } = await this.supabase
      .from('sale_items')
      .insert(itemsToInsert);

    if (itemsError) throw itemsError;

    // 3. Reduce stock
    for (const item of dto.items) {
      await this.supabase.rpc('decrease_stock_batch', {
        batch_id: item.stock_batch_id,
        qty: item.quantity,
      });
    }

    return {
      sale,
      items: itemsToInsert,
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

    if (error) throw error;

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

    if (error) throw error;

    return data;
  }

  // ✅ DELETE SALE
  async deleteSale(id: number) {
    const { error } = await this.supabase
      .from('sales')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return { message: 'Sale deleted successfully' };
  }
}