import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { ReportsService } from './reports.service';

import { SalesReportQueryDto } from './dto/sales-report-query.dto';
import { InventoryReportQueryDto } from './dto/inventory-report-query.dto';
import { FinancialReportQueryDto } from './dto/financial-report-query.dto';

@UseGuards(JwtGuard)
@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('sales')
  getSalesReport(@Query() query: SalesReportQueryDto) {
    return this.reportsService.getSalesReport(query);
  }

  @Get('inventory')
  getInventoryReport(@Query() query: InventoryReportQueryDto) {
    return this.reportsService.getInventoryReport(query);
  }

  @Get('financial')
  getFinancialReport(@Query() query: FinancialReportQueryDto) {
    return this.reportsService.getFinancialReport(query);
  }
}
