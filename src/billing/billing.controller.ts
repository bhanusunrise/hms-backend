import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { BillingService } from './billing.service';
import { CreateSaleDto } from './dto/create-sale.dto/create-sale.dto';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  // 🔥 CREATE SALE (FULL PAYMENT)
  @Post('create')
  create(@Body() dto: CreateSaleDto) {
    return this.billingService.createSale(dto);
  }

  // 🔹 GET ALL SALES
  @Get()
  findAll() {
    return this.billingService.getSales();
  }

  // 🔹 GET SINGLE SALE
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.billingService.getSaleById(Number(id));
  }

  // 🔥 GET SALE TRANSACTIONS (NEW)
  @Get(':id/transactions')
  getTransactions(@Param('id') id: string) {
    return this.billingService.getSaleTransactions(Number(id));
  }

  // 🔹 DELETE SALE
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.billingService.deleteSale(Number(id));
  }
}