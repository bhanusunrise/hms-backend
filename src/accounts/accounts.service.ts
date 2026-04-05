import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AccountsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 CREATE ACCOUNT
  async createAccount(dto: any) {
    const { data, error } = await this.supabase
      .from('accounts')
      .insert(dto)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 FETCH ACCOUNTS
  async fetchAccounts(query: any) {
    const {
      q,
      limit = 10,
      offset = 0,
      order_by = 'id',
      order_dir = 'desc',
    } = query;

    let request = this.supabase
      .from('accounts')
      .select('*', { count: 'exact' });

    // 🔍 Search
    if (q) {
      request = request.or(
        `name.ilike.%${q}%,type.ilike.%${q}%`
      );
    }

    // 📊 Sorting
    request = request.order(order_by, {
      ascending: order_dir === 'asc',
    });

    // 📦 Pagination
    request = request.range(offset, offset + limit - 1);

    const { data, error, count } = await request;

    if (error) throw new Error(error.message);

    return {
      count,
      data,
    };
  }

  // 🔹 GET SINGLE ACCOUNT
  async getAccountById(id: number) {
    const { data, error } = await this.supabase
      .from('accounts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 UPDATE ACCOUNT
  async updateAccount(id: number, dto: any) {
    const { data, error } = await this.supabase
      .from('accounts')
      .update(dto)
      .eq('id', id)
      .select();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 DELETE ACCOUNT
  async deleteAccount(body: any) {
    const { id, ids } = body;

    let request = this.supabase.from('accounts').delete();

    if (id) {
      request = request.eq('id', id);
    } else if (ids) {
      request = request.in('id', ids);
    } else {
      throw new Error('Provide id or ids');
    }

    const { error } = await request;

    if (error) throw new Error(error.message);

    return {
      message: 'Deleted successfully',
    };
  }
}