import { Global, Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailService } from './mail.service';

@Global() // ✅ ADD THIS
@Module({
  imports: [
    MailerModule.forRoot({
      transport: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: process.env.GMAIL,
          pass: process.env.GOOGLE_APP_PASSWORD,
        },
      },
      defaults: {
        from: '"No Reply" <' + process.env.GMAIL + '>',
      },
    }),
  ],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}