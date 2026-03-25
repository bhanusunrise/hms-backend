import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { SupabaseModule } from '../supabase/supabase.module';
import { MailModule } from '../mail/mail.module'; // ✅ ADD THIS

@Module({
  imports: [
    SupabaseModule, // (optional if global, but safe)
    MailModule,     // ✅ REQUIRED
  ],
  providers: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}