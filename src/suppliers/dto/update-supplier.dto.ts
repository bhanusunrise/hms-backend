import { IsString, IsOptional, IsNumber, IsEmail } from 'class-validator';

export class UpdateSupplierDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsNumber()
  contact_no?: number;

  @IsOptional()
  @IsEmail()
  email?: string;
}