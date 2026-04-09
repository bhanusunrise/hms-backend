import { Inject, Injectable } from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto.ts/create-transaction.dto.ts';

@Injectable()
export class TransactionsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  // 🔹 CREATE TRANSACTION (Cash In / Cash Out)
  async createTransaction(dto: CreateTransactionDto) {
    const { from_account_id, to_account_id, amount, type, description } = dto;

    // ✅ Basic Validation
    if (!amount || amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    if (type === 'cash_in' && !to_account_id) {
      throw new Error('Cash in requires to_account_id');
    }

    if (type === 'cash_out' && !from_account_id) {
      throw new Error('Cash out requires from_account_id');
    }

    const { data, error } = await this.supabase
      .from('transactions')
      .insert({
        from_account_id,
        to_account_id,
        amount,
        type,
        description,
      })
      .select(`
  id,
  from_account_id,
  to_account_id,
  amount,
  type,
  description,
  created_at,
  from_account:accounts!fk_from_account (
    id,
    name
  ),
  to_account:accounts!fk_to_account (
    id,
    name
  )
`)
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  // 🔹 FETCH TRANSACTIONS
  async fetchTransactions(query: any) {
    const {
      limit = 10,
      offset = 0,
      order_by = 'created_at',
      order_dir = 'desc',
      type,
    } = query;

    let request = this.supabase
      .from('transactions')
      .select(`
  id,
  from_account_id,
  to_account_id,
  amount,
  type,
  description,
  created_at,
  from_account:accounts!fk_from_account (
    id,
    name
  ),
  to_account:accounts!fk_to_account (
    id,
    name
  )
`);

    // 🔍 Filter by type (cash_in / cash_out)
    if (type) {
      request = request.eq('type', type);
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
}