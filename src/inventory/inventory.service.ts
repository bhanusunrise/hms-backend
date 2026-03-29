import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class InventoryService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  async upsert(item_id: number, location_id: number, quantity: number) {
    // check existing
    const { data: existing } = await this.supabase
      .from('inventory')
      .select('*')
      .eq('item_id', item_id)
      .eq('location_id', location_id)
      .maybeSingle();

    if (existing) {
      const { data, error } = await this.supabase
        .from('inventory')
        .update({ quantity: existing.quantity + quantity })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    }

    const { data, error } = await this.supabase
      .from('inventory')
      .insert([{ item_id, location_id, quantity }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async reduce(item_id: number, location_id: number, quantity: number) {
    const { data: existing, error } = await this.supabase
      .from('inventory')
      .select('*')
      .eq('item_id', item_id)
      .eq('location_id', location_id)
      .single();

    if (error) throw new Error(error.message);

    if (existing.quantity < quantity) {
      throw new Error('Insufficient stock');
    }

    const { data, error: updateError } = await this.supabase
      .from('inventory')
      .update({ quantity: existing.quantity - quantity })
      .eq('id', existing.id)
      .select()
      .single();

    if (updateError) throw new Error(updateError.message);
    return data;
  }

  async findAll() {
  const { data, error } = await this.supabase
    .from("inventory")
    .select(`
      id,
      quantity,
      item_id,
      location_id,
      items ( id, name ),
      locations ( id, name )
    `);

  if (error) throw new Error(error.message);
  return data;
}
}