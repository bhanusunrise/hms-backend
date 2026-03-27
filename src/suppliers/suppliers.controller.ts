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

  @Post()
  create(@Body() dto: CreateSupplierDto) {
    return this.suppliersService.createSupplier(dto);
  }

  @Get()
  fetch(@Query() query: any) {
    return this.suppliersService.fetchSuppliers(query);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.suppliersService.getSupplierById(Number(id));
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSupplierDto) {
    return this.suppliersService.updateSupplier(Number(id), dto);
  }

  @Delete()
  delete(@Body() body: any) {
    return this.suppliersService.deleteSupplier(body);
  }
}