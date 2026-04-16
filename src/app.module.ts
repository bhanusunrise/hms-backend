import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SupabaseModule } from './supabase/supabase.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { UnitsModule } from './units/units.module';
import { ItemsModule } from './items/items.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { SupplierOrdersModule } from './supplier_orders/supplier_orders.module';
import { LocationsModule } from './locations/locations.module';
import { InventoryModule } from './inventory/inventory.module';
import { StockBatchesModule } from './stock-batches/stock-batches.module';
import { BillingModule } from './billing/billing.module';
import { ReturnsModule } from './returns/returns.module';
import { MailModule } from './mail/mail.module';
import { StorageModule } from './storage/storage.module';
import { SupplierReturnsModule } from './supplier-returns/supplier-returns.module';
import { AccountsService } from './accounts/accounts.service';
import { AccountsModule } from './accounts/accounts.module';
import { TransactionsController } from './transactions/transactions.controller';
import { TransactionsModule } from './transactions/transactions.module';
import { BarcodeModule } from './barcode/barcode.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    SupabaseModule,
    AuthModule,
    UsersModule,
    UnitsModule,
    ItemsModule,
    SuppliersModule,
    SupplierOrdersModule,
    LocationsModule,
    InventoryModule,
    StockBatchesModule,
    BillingModule,
    ReturnsModule,
    MailModule,
    StorageModule,
    SupplierReturnsModule,
    AccountsModule,
    TransactionsModule,
    BarcodeModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}