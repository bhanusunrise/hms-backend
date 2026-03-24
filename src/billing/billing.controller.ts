import { Body, Controller, Get, Post } from '@nestjs/common';
import { BillingService } from './billing.service';
import { CreateSaleDto } from './dto/create-sale.dto/create-sale.dto';

@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post('create')
  create(@Body() dto: CreateSaleDto) {
    return this.billingService.createSale(dto);
  }

  @Get()
  findAll() {
    return this.billingService.getSales();
  }
}