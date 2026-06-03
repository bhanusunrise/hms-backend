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

 
}