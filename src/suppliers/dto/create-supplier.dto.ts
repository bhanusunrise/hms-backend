import { IsString, IsOptional, IsEmail } from 'class-validator';

export class CreateSupplierDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString() // ⚠️ change from number → string (phones shouldn't be numbers)
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}