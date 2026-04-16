import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class DashboardService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  private applyDateFilter(query: any, from?: string, to?: string) {
    if (from) query = query.gte('created_at', from);
    if (to) query = query.lte('created_at', to);
    return query;
  }

  async getDashboard(query: any) {
    const { from_date, to_date, limit = 5 } = query;

    // 🔹 TOTAL ORDERS
    const totalOrdersQuery = this.applyDateFilter(
      this.supabase
        .from('supplier_orders')
        .select('*', { count: 'exact', head: true }),
      from_date,
      to_date,
    );

    // 🔹 TOTAL SUPPLIER RETURNS
    const supplierReturnsQuery = this.applyDateFilter(
      this.supabase
        .from('supplier_returns')
        .select('*', { count: 'exact', head: true }),
      from_date,
      to_date,
    );

    // 🔹 TOTAL BILL RETURNS
    const billReturnsQuery = this.applyDateFilter(
      this.supabase
        .from('returns')
        .select('*', { count: 'exact', head: true }),
      from_date,
      to_date,
    );

    // 🔥 UPDATED: TOTAL INCOME
    const incomeQuery = this.applyDateFilter(
      this.supabase
        .from('transactions')
        .select('amount')
        .in('type', ['sale', 'supplier_return_refund', 'cash_in']),
      from_date,
      to_date,
    );

    // 🔥 UPDATED: TOTAL EXPENSES
    const expenseQuery = this.applyDateFilter(
      this.supabase
        .from('transactions')
        .select('amount')
        .in('type', ['sale_return', 'supplier_purchase', 'cash_out']),
      from_date,
      to_date,
    );

    // 🔹 ACTIVE ACCOUNTS
    const accountsQuery = this.supabase
      .from('accounts')
      .select('*', { count: 'exact', head: true });

    // 🔹 RECENT BILLS
    const recentBillsQuery = this.supabase
      .from('sales')
      .select(`
        *,
        sale_items (
          *,
          stock_batches (
            *,
            items (*)
          )
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    // 🔹 RECENT SUPPLIER RETURNS
    const recentSupplierReturnsQuery = this.supabase
      .from('supplier_returns')
      .select(`
        *,
        supplier_return_items (
          *,
          items (*)
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    // 🔹 RECENT BILL RETURNS
    const recentReturnsQuery = this.supabase
      .from('returns')
      .select(`
        *,
        return_items (
          *,
          items (*)
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit);

    // 🔹 MOST / LEAST SOLD ITEMS
    const salesAggQuery = this.supabase
      .from('sale_items')
      .select(`
        quantity,
        stock_batches (
          item_id,
          items (id, name)
        )
      `);

    // 🔥 EXECUTE ALL IN PARALLEL
    const [
      totalOrders,
      supplierReturns,
      billReturns,
      incomeRes,
      expenseRes,
      accounts,
      recentBills,
      recentSupplierReturns,
      recentReturns,
      salesAgg,
    ] = await Promise.all([
      totalOrdersQuery,
      supplierReturnsQuery,
      billReturnsQuery,
      incomeQuery,
      expenseQuery,
      accountsQuery,
      recentBillsQuery,
      recentSupplierReturnsQuery,
      recentReturnsQuery,
      salesAggQuery,
    ]);

    if (salesAgg.error) throw new Error(salesAgg.error.message);

    // 🔥 PROCESS SALES AGGREGATION
    const itemMap: any = {};

    for (const row of salesAgg.data || []) {
      const item = row.stock_batches?.items;
      if (!item) continue;

      const id = item.id;

      if (!itemMap[id]) {
        itemMap[id] = {
          item_id: id,
          name: item.name,
          sold: 0,
        };
      }

      itemMap[id].sold += row.quantity;
    }

    const itemsArray = Object.values(itemMap);

    itemsArray.sort((a: any, b: any) => b.sold - a.sold);

    const mostSold = itemsArray.slice(0, 5);
    const leastSold = itemsArray.slice(-5);

    // 🔥 TOTAL INCOME
    const totalIncome = (incomeRes.data || []).reduce(
      (sum: number, i: any) => sum + Number(i.amount),
      0,
    );

    // 🔥 TOTAL EXPENSES
    const totalExpenses = (expenseRes.data || []).reduce(
      (sum: number, i: any) => sum + Number(i.amount),
      0,
    );

    return {
      total_orders: totalOrders.count || 0,
      total_supplier_returns: supplierReturns.count || 0,
      total_bill_returns: billReturns.count || 0,

      most_sold_items: mostSold,
      least_sold_items: leastSold,

      recent_bills: recentBills.data || [],
      recent_supplier_returns: recentSupplierReturns.data || [],
      recent_bill_returns: recentReturns.data || [],

      total_active_accounts: accounts.count || 0,

      total_income: totalIncome,
      total_expenses: totalExpenses,
      total_profit: totalIncome - totalExpenses,
    };
  }
}