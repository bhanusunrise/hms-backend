import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtGuard } from 'src/auth/guards/jwt.guard';
import { ReportsService } from './reports.service';

import { InventoryReportQueryDto } from './dto/inventory-report-query.dto';

@UseGuards(JwtGuard)
@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('inventory')
  getInventoryReport(@Query() query: InventoryReportQueryDto) {
    return this.reportsService.getInventoryReport(query);
  }
}