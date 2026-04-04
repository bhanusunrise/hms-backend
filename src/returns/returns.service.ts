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
    const { items, ...returnData } = dto;

    // 🔥 role-based status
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

    // 🔹 Insert items ONLY (no stock updates here)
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
          throw new Error(
            `Return quantity exceeds sold quantity`,
          );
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

    // 🔹 Update total
    await this.supabase
      .from('returns')
      .update({ total_amount: totalAmount })
      .eq('id', returnRecord.id);

    // 🔥 If admin → auto approve stock
    if (status === 'approved') {
      await this.applyStockUpdates(returnRecord.id);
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
    // 🔹 get return
    const { data: returnData, error } = await this.supabase
      .from('returns')
      .select('*')
      .eq('id', returnId)
      .single();

    if (error) throw new Error(error.message);

    if (returnData.status === 'approved') {
      throw new Error('Return already approved');
    }

    // 🔹 apply stock updates
    await this.applyStockUpdates(returnId);

    // 🔹 update status
    await this.supabase
      .from('returns')
      .update({ status: 'approved' })
      .eq('id', returnId);

    return { message: 'Return approved successfully' };
  }

  // 🔥 DELETE RETURN
  async deleteReturn(returnId: number) {
    // 🔹 delete items first
    const { error: itemError } = await this.supabase
      .from('return_items')
      .delete()
      .eq('return_id', returnId);

    if (itemError) throw new Error(itemError.message);

    // 🔹 delete return
    const { error } = await this.supabase
      .from('returns')
      .delete()
      .eq('id', returnId);

    if (error) throw new Error(error.message);

    return { message: 'Return deleted successfully' };
  }

  // 🔥 APPLY STOCK (used in approve)
  private async applyStockUpdates(returnId: number) {
    const { data: items, error } = await this.supabase
      .from('return_items')
      .select('*')
      .eq('return_id', returnId);

    if (error) throw new Error(error.message);

    for (const item of items) {
      // 🔹 get batch
      const { data: batch } = await this.supabase
        .from('stock_batches')
        .select('*')
        .eq('id', item.stock_batch_id)
        .single();

      // 🔹 restore stock
      await this.supabase
        .from('stock_batches')
        .update({
          quantity_remaining:
            batch.quantity_remaining + item.quantity,
        })
        .eq('id', batch.id);

      // 🔹 update inventory
      await this.supabase.rpc('increment_inventory', {
        item_id_param: item.item_id,
        location_id_param: batch.location_id,
        qty: item.quantity,
      });
    }
  }

  async getAllReturns() {
    const { data, error } = await this.supabase
      .from('returns')
      .select(`*, users(name)`)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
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
}