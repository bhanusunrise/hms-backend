import { CreateSaleItemDto } from '../create-sale-item.dto/create-sale-item.dto';

export class CreateSaleDto {
  customer_name?: string;
  user_id?: number;
  discount?: number;
  items: CreateSaleItemDto[];

  account_id?: number;
}
