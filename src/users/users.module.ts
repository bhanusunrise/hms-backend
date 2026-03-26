import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { SupabaseModule } from '../supabase/supabase.module';
import { MailModule } from '../mail/mail.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [
    SupabaseModule,
    MailModule,
    StorageModule, // ✅ ADD
  ],
  providers: [UsersService],
  controllers: [UsersController],
})
export class UsersModule {}