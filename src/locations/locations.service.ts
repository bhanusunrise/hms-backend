import { Inject, Injectable } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class LocationsService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    private readonly supabase: SupabaseClient,
  ) {}

  async create(name: string, description?: string) {
    const { data, error } = await this.supabase
      .from('locations')
      .insert([{ name, description }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async findAll() {
    const { data, error } = await this.supabase
      .from('locations')
      .select('*');

    if (error) throw new Error(error.message);
    return data;
  }
}