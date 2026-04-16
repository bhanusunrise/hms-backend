import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateSupplierOrderItemDto {
  @IsOptional()
  @IsNumber()
  item_id?: number;

  // 🔥 NEW (optional barcode support)
  @IsOptional()
  @IsString()
  barcode?: string;

  @IsNumber()
  unit_price: number;

  @IsNumber()
  quantity: number;
}