import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';
import { CreateReturnDto } from './dto/create-return.dto/create-return.dto';

@Injectable()
export class ReturnsService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  async createReturn(dto: CreateReturnDto) {
    const { items, ...returnData } = dto;

    // 1. Create return
    const { data: returnRecord, error: returnError } =
      await this.supabase
        .from('returns')
        .insert([{ ...returnData, status: 'approved' }])
        .select()
        .single();

    if (returnError) throw new Error(returnError.message);

    let totalAmount = 0;

    // 2. Process items
    for (const item of items) {
      const subtotal = item.quantity * item.unit_price;
      totalAmount += subtotal;

      // insert return item
      const { error: itemError } = await this.supabase
        .from('return_items')
        .insert([
          {
            return_id: returnRecord.id,
            item_id: item.item_id,
            stock_batch_id: item.stock_batch_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal,
            reason: item.reason,
          },
        ]);

      if (itemError) throw new Error(itemError.message);

      // get batch
      const { data: batch, error: batchError } =
        await this.supabase
          .from('stock_batches')
          .select('*')
          .eq('id', item.stock_batch_id)
          .single();

      if (batchError) throw new Error(batchError.message);

      // restore batch qty
      const { error: updateBatchError } = await this.supabase
        .from('stock_batches')
        .update({
          quantity_remaining:
            batch.quantity_remaining + item.quantity,
        })
        .eq('id', batch.id);

      if (updateBatchError)
        throw new Error(updateBatchError.message);

      // update inventory
      await this.supabase.rpc('increment_inventory', {
        item_id_param: item.item_id,
        location_id_param: batch.location_id,
        qty: item.quantity,
      });
    }

    // 3. update total
    await this.supabase
      .from('returns')
      .update({ total_amount: totalAmount })
      .eq('id', returnRecord.id);

    return {
      success: true,
      return_id: returnRecord.id,
      total_amount: totalAmount,
    };
  }

  async getAllReturns() {
    const { data, error } = await this.supabase
      .from('returns')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  async getReturnItems(return_id: number) {
    const { data, error } = await this.supabase
      .from('return_items')
      .select('*')
      .eq('return_id', return_id);

    if (error) throw new Error(error.message);
    return data;
  }
}