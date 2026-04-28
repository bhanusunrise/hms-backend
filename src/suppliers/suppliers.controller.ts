import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  Put,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('suppliers')
export class SuppliersController {
  constructor(private suppliersService: SuppliersService) {}

  // Create a new supplier
  @Post()
  create(@Body() dto: CreateSupplierDto) {
    return this.suppliersService.createSupplier(dto);
  }

  // Fetch suppliers with optional query parameters for filtering, sorting, and pagination
  @Get()
  fetch(@Query() query: any) {
    return this.suppliersService.fetchSuppliers(query);
  }

  // Retrieve a single supplier by id
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.suppliersService.getSupplierById(Number(id));
  }

  // Update a supplier by id
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSupplierDto) {
    return this.suppliersService.updateSupplier(Number(id), dto);
  }

  // Delete supplier(s) using single id or multiple ids
  @Delete()
  delete(@Body() body: any) {
    return this.suppliersService.deleteSupplier(body);
  }
}