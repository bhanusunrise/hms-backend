import {
  IsNumber,
  IsOptional,
  IsDateString,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateSupplierOrderItemDto } from './create-supplier-order-item.dto';

export class CreateSupplierOrderDto {
  @IsNumber()
  supplier_id: number;

  @IsOptional()
  @IsDateString()
  ordered_data?: string;

  @IsOptional()
  @IsDateString()
  expected_date?: string;

  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateSupplierOrderItemDto)
  items: CreateSupplierOrderItemDto[];
}
