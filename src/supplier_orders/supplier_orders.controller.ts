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

  /**
   * Create a new supplier order.
   * This endpoint inserts the order and its associated items.
   */
  @Post()
  create(@Body() dto: CreateSupplierOrderDto) {
    return this.service.createSupplierOrder(dto);
  }

  /**
   * Update an existing supplier order.
   * This replaces order fields and optionally its items.
   */
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: any,
  ) {
    return this.service.updateSupplierOrder(Number(id), dto);
  }

  /**
   * Retrieve all supplier orders with optional search, sorting, and pagination.
   * Query params:
   * - q: search keyword
   * - limit: number of records to return
   * - offset: number of records to skip
   * - order_by: column to sort by
   * - order_dir: asc or desc
   */
  @Get()
  fetch(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('order_by') orderBy?: string,
    @Query('order_dir') orderDir?: 'asc' | 'desc',
  ) {
    return this.service.fetchSupplierOrders({
      q,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
      order_by: orderBy,
      order_dir: orderDir,
    });
  }

  /**
   * Retrieve a single supplier order by its identifier.
   */
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.service.getSupplierOrderById(Number(id));
  }

  /**
   * Delete a supplier order by its identifier.
   */
  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.deleteSupplierOrder(Number(id));
  }

  /**
   * Record a payment for a supplier order.
   */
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

  /**
   * Retrieve all payments related to a supplier order.
   */
  @Get(':id/payments')
  getPayments(@Param('id') id: string) {
    return this.service.getSupplierOrderPayments(Number(id));
  }
}