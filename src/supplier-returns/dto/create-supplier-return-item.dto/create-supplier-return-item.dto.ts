export class CreateSupplierReturnItemDto {
  item_id: number;
  supplier_order_item_id: number;

  stock_batch_id?: number; // optional (if stock already created)

  quantity: number;
  unit_price: number;

  reason?: string;
}
