import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { CreateReturnDto } from './dto/create-return.dto/create-return.dto';

@Injectable()
export class ReturnsService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  async createReturn(dto: CreateReturnDto, userId: number) {
    const { items, ...returnData } = dto;

    // 🔹 1. Create return (attach user_id)
    const { data: returnRecord, error: returnError } =
      await this.supabase
        .from('returns')
        .insert([
          {
            ...returnData,
            user_id: userId, // ✅ IMPORTANT
            status: 'approved',
          },
        ])
        .select()
        .single();

    if (returnError) throw new Error(returnError.message);

    let totalAmount = 0;

    // 🔹 2. Process items
    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error('Quantity must be greater than 0');
      }

      const subtotal = item.quantity * item.unit_price;
      totalAmount += subtotal;

      // 🔥 Validate sale_item (prevent over-return)
      if (item.sale_item_id) {
        const { data: saleItem, error: saleItemError } =
          await this.supabase
            .from('sale_items')
            .select('*')
            .eq('id', item.sale_item_id)
            .single();

        if (saleItemError) throw new Error(saleItemError.message);

        if (item.quantity > saleItem.quantity) {
          throw new Error(
            `Return quantity exceeds sold quantity for sale_item_id ${item.sale_item_id}`,
          );
        }
      }

      // 🔹 Insert return item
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

      // 🔹 Get batch
      const { data: batch, error: batchError } =
        await this.supabase
          .from('stock_batches')
          .select('*')
          .eq('id', item.stock_batch_id)
          .single();

      if (batchError) throw new Error(batchError.message);

      // 🔹 Restore batch quantity
      const { error: updateBatchError } = await this.supabase
        .from('stock_batches')
        .update({
          quantity_remaining:
            batch.quantity_remaining + item.quantity,
        })
        .eq('id', batch.id);

      if (updateBatchError)
        throw new Error(updateBatchError.message);

      // 🔹 Update inventory
      const { error: rpcError } = await this.supabase.rpc(
        'increment_inventory',
        {
          item_id_param: item.item_id,
          location_id_param: batch.location_id,
          qty: item.quantity,
        },
      );

      if (rpcError) throw new Error(rpcError.message);
    }

    // 🔹 3. Update total
    const { error: updateError } = await this.supabase
      .from('returns')
      .update({ total_amount: totalAmount })
      .eq('id', returnRecord.id);

    if (updateError) throw new Error(updateError.message);

    return {
      success: true,
      return_id: returnRecord.id,
      total_amount: totalAmount,
    };
  }

  async getAllReturns() {
    const { data, error } = await this.supabase
      .from('returns')
      .select(`
        *,
        users(name)
      `)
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