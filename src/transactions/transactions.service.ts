import { Inject, Injectable } from '@nestjs/common';
import { CreateTransactionDto } from './dto/create-transaction.dto.ts/create-transaction.dto.ts';

/**
 * Service responsible for transaction business logic and database interaction.
 */
@Injectable()
export class TransactionsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  /**
   * Create a new transaction.
   * Performs basic validation before inserting into the database.
   */
  async createTransaction(dto: CreateTransactionDto) {
    const { from_account_id, to_account_id, amount, type, description } = dto;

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


/**
 * Fetch transactions with support for:
 * - Search across transaction fields and account names
 * - Filtering by type
 * - Sorting with column validation
 * - Pagination
 *
 * Uses database view to enable relational search safely.
 */
async fetchTransactions(params: {
  q?: string;
  type?: string;
  limit?: number;
  offset?: number;
  order_by?: string;
  order_dir?: 'asc' | 'desc';
}) {
  const {
    q,
    type,
    limit = 10,
    offset = 0,
    order_by = 'created_at',
    order_dir = 'desc',
  } = params;

  /**
   * Define allowed columns for sorting.
   */
  const validColumns = [
    'id',
    'type',
    'amount',
    'description',
    'created_at',
  ];

  const orderColumn = validColumns.includes(order_by)
    ? order_by
    : 'created_at';

  const orderDirection = order_dir === 'asc' ? 'asc' : 'desc';

  /**
   * Query from the view for search capability.
   */
  let request = this.supabase
    .from('transactions_view')
    .select('*', { count: 'exact' });

  /**
   * Filter by type.
   */
  if (type) {
    request = request.eq('type', type);
  }

  /**
   * Apply search across multiple fields.
   */
  if (q) {
  const search = q.trim();

  const isNumber = !isNaN(Number(search));

  const conditions = [
    `type.ilike.%${search}%`,
    `description.ilike.%${search}%`,
    `from_account_name.ilike.%${search}%`,
    `to_account_name.ilike.%${search}%`,
  ];

  if (isNumber) {
    conditions.push(`id.eq.${Number(search)}`);
  }

  request = request.or(conditions.join(","));
}
  /**
   * Apply sorting.
   */
  request = request.order(orderColumn, {
    ascending: orderDirection === 'asc',
  });

  /**
   * Apply pagination.
   */
  request = request.range(offset, offset + limit - 1);

  const { data, error, count } = await request;

  if (error) throw new Error(error.message);

  /**
   * Map view fields back to frontend structure.
   * This preserves your existing response format.
   */
  const formatted = (data || []).map((t: any) => ({
    ...t,
    from_account: t.from_account_id
      ? { id: t.from_account_id, name: t.from_account_name }
      : null,
    to_account: t.to_account_id
      ? { id: t.to_account_id, name: t.to_account_name }
      : null,
  }));

  return {
    count: count || 0,
    data: formatted,
  };
}
}