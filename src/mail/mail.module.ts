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
        // 🔥 DEBUG HERE (correct place)
        console.log("📧 MAIL DEBUG --------------------");
        console.log("GMAIL:", config.get('GMAIL') || "❌ MISSING");
        console.log(
          "APP PASSWORD:",
          config.get('GOOGLE_APP_PASSWORD') ? "✅ LOADED" : "❌ MISSING"
        );
        console.log("EMAIL_PORT:", config.get('EMAIL_PORT') || "❌ MISSING");
        console.log("----------------------------------");

        return {
          transport: {
  host: 'smtp-relay.brevo.com',
  port: 587,
  secure: false,
  auth: {
    user: 'info@harwarebuddy.com', // 👈 your domain email
    pass: process.env.BREVO_API_KEY,
  },
},
defaults: {
  from: `"Hardware Buddy" <info@harwarebuddy.com>`,
},
        };
      },
      imports: undefined
    }),
  ],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}