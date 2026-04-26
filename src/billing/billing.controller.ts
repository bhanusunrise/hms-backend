import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { BillingService } from './billing.service';
import { CreateSaleDto } from './dto/create-sale.dto/create-sale.dto';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  /**
   * Create a new sale with full payment.
   * This endpoint calculates totals, inserts sale and items,
   * updates stock, and records the transaction.
   */
  @Post('create')
  create(@Body() dto: CreateSaleDto) {
    return this.billingService.createSale(dto);
  }

  /**
   * Retrieve all sales with optional search, sorting, and pagination.
   * Query params:
   * - q: search keyword
   * - limit: number of records to return
   * - offset: number of records to skip
   * - order_by: column to sort by
   * - order_dir: asc or desc
   */
  @Get()
  findAll(
    @Query('q') q?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('order_by') orderBy?: string,
    @Query('order_dir') orderDir?: 'asc' | 'desc',
  ) {
    return this.billingService.getSales({
      q,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
      order_by: orderBy,
      order_dir: orderDir,
    });
  }

  /**
   * Retrieve a single sale by its identifier.
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.billingService.getSaleById(Number(id));
  }

  /**
   * Retrieve all transactions related to a specific sale.
   */
  @Get(':id/transactions')
  getTransactions(@Param('id') id: string) {
    return this.billingService.getSaleTransactions(Number(id));
  }

  /**
   * Delete a sale by its identifier.
   */
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.billingService.deleteSale(Number(id));
  }
}