import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Query,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { SupplierOrdersService } from './supplier_orders.service';
import { CreateSupplierOrderDto } from './dto/create-supplier-order.dto';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('supplier-orders')
export class SupplierOrdersController {
  constructor(private service: SupplierOrdersService) {}

  @Post()
  create(@Body() dto: CreateSupplierOrderDto) {
    return this.service.createSupplierOrder(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.service.updateSupplierOrder(Number(id), dto);
  }

  @Get()
  fetch(@Query() query: any) {
    return this.service.fetchSupplierOrders(query);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.service.getSupplierOrderById(Number(id));
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.deleteSupplierOrder(Number(id));
  }

  @Post(':id/pay')
  pay(
    @Param('id') id: string,
    @Body() body: { account_id: number; amount: number },
  ) {
    return this.service.paySupplierOrder(
      Number(id),
      body.account_id,
      body.amount,
    );
  }

  @Get(':id/payments')
  getPayments(@Param('id') id: string) {
    return this.service.getSupplierOrderPayments(Number(id));
  }
}
