import { Global, Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailService } from './mail.service';
import { ConfigService } from '@nestjs/config';

@Global()
@Module({
  imports: [
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        console.log("📧 MAIL DEBUG --------------------");
        console.log(
          "BREVO API KEY:",
          config.get('BREVO_API_KEY') ? "✅ LOADED" : "❌ MISSING"
        );
        console.log("----------------------------------");

        return {
          transport: {
            host: 'smtp-relay.brevo.com',
            port: 587,
            secure: false,
            auth: {
              user: config.get('BREVO_EMAIL'), // 👈 better to store in env
              pass: config.get('BREVO_API_KEY'),
            },
          },
          defaults: {
            from: `"Hardware Buddy" <${config.get('BREVO_EMAIL')}>`,
          },
        };
      },
    }),
  ],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}