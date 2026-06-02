import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
  Req,
  Delete,
  Patch,
  Query,
} from '@nestjs/common';
import { SupplierReturnsService } from './supplier-returns.service';
import { CreateSupplierReturnDto } from './dto/create-supplier-return.dto/create-supplier-return.dto';
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';

@UseGuards(JwtGuard, RolesGuard)
@Controller('supplier-returns')
export class SupplierReturnsController {
  constructor(private readonly service: SupplierReturnsService) {}


  @Roles('admin')
@Post(':id/refund')
refund(
  @Param('id') id: string,
  @Body() body: { amount: number; account_id?: number }
) {
  return this.service.refundSupplierReturn(
    Number(id),
    body
  );
}

  // 🔹 CREATE
  @Roles('admin')
  @Post()
  create(@Body() dto: CreateSupplierReturnDto, @Req() req: any) {
    return this.service.createSupplierReturn(dto, req.user);
  }

  // Get supplier returns with search, sorting, and pagination.
@Roles('admin')
@Get()
fetchSupplierReturns(
  @Query('q') q?: string,
  @Query('limit') limit?: string,
  @Query('offset') offset?: string,
  @Query('order_by') order_by?: string,
  @Query('order_dir') order_dir?: 'asc' | 'desc',
  @Query('status') status?: string
) {
  return this.service.fetchSupplierReturns({
    q,
    limit: limit ? Number(limit) : undefined,
    offset: offset ? Number(offset) : undefined,
    order_by,
    order_dir,
    status
  });
}
  // 🔹 GET ITEMS
  @Roles('admin')
  @Get(':id/items')
  findItems(@Param('id') id: number) {
    return this.service.getSupplierReturnItems(Number(id));
  }

  // 🔥 APPROVE
  @Roles('admin')
  @Patch(':id/approve')
  approve(@Param('id') id: number) {
    return this.service.approveSupplierReturn(Number(id));
  }

  // 🔥 DELETE
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.service.deleteSupplierReturn(Number(id));
  }

  @Roles('admin')
  @Get(':id/transactions')
  getTransactions(@Param('id') id: string) {
  return this.service.getSupplierReturnTransactions(Number(id));
}
}