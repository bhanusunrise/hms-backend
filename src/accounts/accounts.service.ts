import { Inject, Injectable } from '@nestjs/common';
import { FetchAccountsDto } from './dto/fetch-accounts.dto/fetch-accounts.dto';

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

  async fetchAccounts(query: FetchAccountsDto) {
  const {
    q,
    limit = 10,
    offset = 0,
    order_by = 'id',
    order_dir = 'desc',
  } = query;

  /*
    Initialize base query with exact count.
    This ensures frontend pagination can use total record count.
  */
  let request = this.supabase
    .from('accounts')
    .select('*', { count: 'exact' });

  /*
    Apply search filtering if query is provided.
    Uses ilike for case-insensitive partial matching.
  */
  if (q && q.trim() !== '') {
    const search = q.trim();
    request = request.or(
      `name.ilike.%${search}%,type.ilike.%${search}%`
    );
  }

  /*
    Apply sorting.
    order_by is restricted via DTO to prevent invalid column usage.
  */
  request = request.order(order_by, {
    ascending: order_dir === 'asc',
  });

  /*
    Apply pagination.
    Maintains backward compatibility with existing limit/offset usage.
  */
  request = request.range(offset, offset + limit - 1);

  const { data, error, count } = await request;

  if (error) {
    throw new Error(error.message);
  }

  /*
    Return standardized response structure.
    count is required for frontend pagination.
  */
  return {
    count: count ?? 0,
    data: data ?? [],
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