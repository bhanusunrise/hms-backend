import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ReportsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}

  private applyDateFilter(query: any, from?: string, to?: string) {
    if (from) query = query.gte('created_at', from);
    if (to) query = query.lte('created_at', to);
    return query;
  }

  // =============================
  // SALES REPORT
  // =============================
  async getSalesReport(query: any) {
    const { from_date, to_date } = query;

    const salesQuery = this.applyDateFilter(
      this.supabase
        .from('sales')
        .select(`
          *,
          sale_items (
            quantity,
            subtotal,
            stock_batches (
              purchase_price,
              selling_price,
              items (id, name)
            )
          )
        `),
      from_date,
      to_date,
    );

    const { data, error } = await salesQuery;

    if (error) throw new Error(error.message);

    // 🔥 Business aggregation happens here
    let totalSales = 0;
    let totalProfit = 0;

    for (const sale of data || []) {
      totalSales += Number(sale.final_amount);

      for (const item of sale.sale_items || []) {
        const batch = item.stock_batches;
        if (!batch) continue;

        const profit =
          (batch.selling_price - batch.purchase_price) * item.quantity;

        totalProfit += profit;
      }
    }

    return {
      total_sales: totalSales,
      total_profit: totalProfit,
      total_orders: data.length,
      data,
    };
  }

  // =============================
  // INVENTORY REPORT
  // =============================
  async getInventoryReport(query: any) {
    const { low_stock_only } = query;

    let inventoryQuery = this.supabase
      .from('inventory')
      .select(`
        *,
        items (*),
        locations (*)
      `);

    const { data, error } = await inventoryQuery;

    if (error) throw new Error(error.message);

    let result = data || [];

    if (low_stock_only) {
      result = result.filter(
        (i: any) => i.quantity <= (i.min_stock || 0),
      );
    }

    return {
      total_items: result.length,
      data: result,
    };
  }

  // =============================
  // FINANCIAL REPORT
  // =============================
  async getFinancialReport(query: any) {
    const { from_date, to_date, type = 'all' } = query;

    let txQuery = this.applyDateFilter(
      this.supabase
        .from('transactions')
        .select('*'),
      from_date,
      to_date,
    );

    const { data, error } = await txQuery;

    if (error) throw new Error(error.message);

    let income = 0;
    let expense = 0;

    for (const tx of data || []) {
      if (['sale', 'supplier_return_refund', 'cash_in'].includes(tx.type)) {
        income += Number(tx.amount);
      }

      if (['sale_return', 'supplier_purchase', 'cash_out'].includes(tx.type)) {
        expense += Number(tx.amount);
      }
    }

    return {
      total_income: income,
      total_expense: expense,
      net_profit: income - expense,
      data,
    };
  }
}