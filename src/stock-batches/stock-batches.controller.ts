import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { StockBatchesService } from './stock-batches.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('stock-batches')
export class StockBatchesController {
  constructor(private readonly service: StockBatchesService) {}

  // 📥 Add stock (purchase)
  @Post('add')
  addStock(
    @Body()
    body: {
      item_id: number;
      location_id: number;
      quantity: number;
      purchase_price: number;
      selling_price: number;
      reference_type?: string;
      reference_id?: number;
    },
  ) {
    return this.service.addStockBatch(body);
  }

  // 📤 Sell stock (FIFO)
  @Post('sell')
  sellStock(
    @Body()
    body: {
      item_id: number;
      location_id: number;
      quantity: number;
    },
  ) {
    return this.service.sellStockFIFO(body);
  }

  // 📊 Get available batches
  @Get()
  getAvailable(
    @Query('item_id') item_id: number,
    @Query('location_id') location_id: number,
  ) {
    return this.service.getAvailableBatches(
      Number(item_id),
      Number(location_id),
    );
  }
}