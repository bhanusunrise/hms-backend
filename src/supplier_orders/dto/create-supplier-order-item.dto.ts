import { IsNumber } from 'class-validator';

export class CreateSupplierOrderItemDto {
  @IsNumber()
  item_id: number;

  @IsNumber()
  unit_price: number;

  @IsNumber()
  quantity: number;
}