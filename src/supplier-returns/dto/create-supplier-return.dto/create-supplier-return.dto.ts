import { CreateSupplierReturnItemDto } from '../create-supplier-return-item.dto/create-supplier-return-item.dto';

export class CreateSupplierReturnDto {
  supplier_order_id: number;
  supplier_id?: number;

  user_id?: number;
  reason?: string;

  items: CreateSupplierReturnItemDto[];
}
