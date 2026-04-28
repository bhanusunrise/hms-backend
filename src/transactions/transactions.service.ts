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
   * - Search across multiple fields
   * - Filtering by type
   * - Sorting with column validation
   * - Pagination using limit and offset
   *
   * This method preserves existing behavior if parameters are not provided.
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
     * Define allowed columns for sorting to prevent invalid queries.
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
     * Base query with relational account data.
     * Count is included for pagination support.
     */
    let request = this.supabase
      .from('transactions')
      .select(
        `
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
      `,
        { count: 'exact' },
      );

    /**
     * Filter by transaction type if provided.
     */
    if (type) {
      request = request.eq('type', type);
    }

    /**
     * Apply search across multiple fields using case-insensitive matching.
     * Includes:
     * - Transaction type
     * - Description
     * - Account names (from and to)
     * - ID (cast to text for safe comparison)
     */
    if (q) {
      request = request.or(`
        type.ilike.%${q}%,
        description.ilike.%${q}%,
        from_account.name.ilike.%${q}%,
        to_account.name.ilike.%${q}%,
        id::text.ilike.%${q}%
      `);
    }

    /**
     * Apply sorting using validated column and direction.
     */
    request = request.order(orderColumn, {
      ascending: orderDirection === 'asc',
    });

    /**
     * Apply pagination using limit and offset.
     */
    request = request.range(offset, offset + limit - 1);

    const { data, error, count } = await request;

    if (error) throw new Error(error.message);

    /**
     * Return consistent response format.
     */
    return {
      count: count || 0,
      data: data || [],
    };
  }
}