import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { BillingService } from './billing.service';
import { CreateSaleDto } from './dto/create-sale.dto/create-sale.dto';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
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