import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { SupabaseModule } from '../supabase/supabase.module';
import { MailModule } from '../mail/mail.module';
import { StorageModule } from '../storage/storage.module';
import { AuthModule } from '../auth/auth.module'; // ✅ IMPORT

@Module({
  imports: [
    SupabaseModule,
    MailModule,
    StorageModule, // ✅ ADD
    AuthModule, // ✅ ADD
  ],
  providers: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}
