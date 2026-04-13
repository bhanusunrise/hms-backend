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
            host: 'smtp.gmail.com',
            port: Number(config.get('EMAIL_PORT')) || 465,
            secure: false,
            family: 4,
            auth: {
              user: config.get('GMAIL'),
              pass: config.get('GOOGLE_APP_PASSWORD'),
            },
          },
          defaults: {
            from: `"No Reply" <${config.get('GMAIL')}>`,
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