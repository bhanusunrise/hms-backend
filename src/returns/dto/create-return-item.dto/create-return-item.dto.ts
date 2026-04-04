export class CreateReturnItemDto {
  item_id: number;
  stock_batch_id: number;
  quantity: number;
  unit_price: number;
  sale_item_id?: number; // ✅ added
  reason?: string;
}