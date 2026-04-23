import { Module } from '@nestjs/common';
import { UnitsService } from './units.service';
import { UnitsController } from './units.controller';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({
  imports: [SupabaseModule], // 🔥 required
  providers: [UnitsService],
  controllers: [UnitsController],
})
export class UnitsModule {}
