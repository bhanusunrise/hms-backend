import { Module } from '@nestjs/common';
import { SupplierOrdersService } from './supplier_orders.service';
import { SupplierOrdersController } from './supplier_orders.controller';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
  imports: [SupabaseModule],
  providers: [SupplierOrdersService],
  controllers: [SupplierOrdersController],
})
export class SupplierOrdersModule {}
