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

  async createSale(dto: CreateSaleDto) {
    let total = 0;

    const itemsWithSubtotal = dto.items.map((item) => {
      const subtotal = item.quantity * item.unit_price;
      total += subtotal;
      return { ...item, subtotal };
    });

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
    const saleItems = itemsWithSubtotal.map((item) => ({
      sale_id: sale.id,
      item_id: item.item_id,
      stock_batch_id: item.stock_batch_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
    }));

    const { error: itemsError } = await this.supabase
      .from('sale_items')
      .insert(saleItems);

    if (itemsError) throw itemsError;

    // 3. (Optional but IMPORTANT) Reduce stock
    for (const item of dto.items) {
      await this.supabase.rpc('decrease_stock_batch', {
        batch_id: item.stock_batch_id,
        qty: item.quantity,
      });
    }

    return {
      sale,
      items: saleItems,
    };
  }

  async getSales() {
    const { data, error } = await this.supabase
      .from('sales')
      .select('*, sale_items(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data;
  }
}