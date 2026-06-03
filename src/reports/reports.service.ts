import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ReportsService {
  constructor(
    @Inject('SUPABASE_CLIENT') private supabase: any,
  ) {}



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

    console.log('Inventory data:', result);

    if (low_stock_only) {
      result = result.filter(
        (i: any) => i.quantity <= (i.min_stock || 0),
      );
    }

    console.log(
  "FINAL RESPONSE:",
  JSON.stringify(
    {
      total_items: result.length,
      data: result,
    },
    null,
    2
  )
);

    return {
      total_items: result.length,
      data: result,
    };
  }

 
}