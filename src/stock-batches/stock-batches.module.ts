import { Module } from '@nestjs/common';
import { StockBatchesService } from './stock-batches.service';
import { StockBatchesController } from './stock-batches.controller';

@Module({
  controllers: [StockBatchesController],
  providers: [StockBatchesService],
  exports: [StockBatchesService],
})
export class StockBatchesModule {}