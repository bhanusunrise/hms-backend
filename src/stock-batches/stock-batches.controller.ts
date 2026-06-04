import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  Param,
  UseGuards,
} from '@nestjs/common';
import { StockBatchesService } from './stock-batches.service';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Controller('stock-batches')
export class StockBatchesController {
  constructor(private readonly service: StockBatchesService) {}

  // 📥 Add stock (create batch)
  @Post('add')
  addStock(
    @Body()
    body: {
      item_id: number;
      location_id: number;
      quantity: number;
      purchase_price: number;
      selling_price: number;
      supplier_order_item_id?: number;
    },
  ) {
    return this.service.addStockBatch(body);
  }

  // 📤 Sell stock (FIFO - existing)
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

  // 🔥 NEW: GET STOCK BY BARCODE
  @Get('barcode/:barcode')
  getByBarcode(
    @Param('barcode') barcode: string,
    @Query('location_id') location_id?: string,
  ) {
    return this.service.getStockByBarcode(
      barcode,
      location_id ? Number(location_id) : undefined,
    );
  }

  // ✅ NEW: Grouped stock by selling price
  @Get('grouped')
  getGroupedStocks(
    @Query('item_id') item_id: string,
    @Query('location_id') location_id?: string,
  ) {
    if (!item_id) {
      throw new Error('item_id is required');
    }

    return this.service.getGroupedBatchesByPrice(
      Number(item_id),
      location_id ? Number(location_id) : undefined,
    );
  }

  // ✅ NEW: Reduce stock FIFO (no sales logic)
  @Put('reduce')
  reduceStock(
    @Body()
    body: {
      item_id: number;
      location_id: number;
      quantity: number;
    },
  ) {
    return this.service.reduceStockFIFO(body);
  }

  // Existing
  // Fetch available stock batches with optional filters, search, sorting, and pagination
@Get()
getAvailable(
  @Query('item_id') item_id?: string,
  @Query('location_id') location_id?: string,
  @Query('q') q?: string,
  @Query('limit') limit?: string,
  @Query('offset') offset?: string,
  @Query('order_by') order_by?: string,
  @Query('order_dir') order_dir?: 'asc' | 'desc',
) {
  return this.service.getAvailableBatches({
    item_id: item_id ? Number(item_id) : undefined,
    location_id: location_id ? Number(location_id) : undefined,
    q,
    limit: limit ? Number(limit) : undefined,
    offset: offset ? Number(offset) : undefined,
    orderBy: order_by,
    orderDir: order_dir,
  });
}


@Get('batched-items')
getBatchedItems(
  @Query('q') q?: string,
  @Query('item_id') item_id?: string,
  @Query('location_id') location_id?: string,
  @Query('limit') limit?: string,
  @Query('offset') offset?: string,
  @Query('order_by') order_by?: string,
  @Query('order_dir') order_dir?: 'asc' | 'desc',
) {
  return this.service.getBatchedItems({
    q,
    item_id: item_id ? Number(item_id) : undefined,
    location_id: location_id ? Number(location_id) : undefined,
    limit: limit ? Number(limit) : undefined,
    offset: offset ? Number(offset) : undefined,
    orderBy: order_by,
    orderDir: order_dir,
  });
}
}