import { IsString, IsOptional, IsNumber, IsEmail } from 'class-validator';

export class CreateSupplierDto {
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