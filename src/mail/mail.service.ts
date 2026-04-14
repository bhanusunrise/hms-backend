import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { otpTemplate } from './templates/otp.template';
import { welcomeTemplate } from './templates/welcome.template';
import { passwordTemplate } from './templates/password.template';

@Injectable()
export class MailService {
  private readonly apiKey: string;
  private readonly sender: string;

  constructor(private config: ConfigService) {
    this.apiKey = this.config.get<string>('BREVO_API_KEY')!;
    this.sender = this.config.get<string>('BREVO_EMAIL')!;
  }

  private async send(to: string, subject: string, html: string) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': this.apiKey,
      },
      body: JSON.stringify({
        sender: {
          name: 'Hardware Buddy',
          email: this.sender,
        },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });

    if (!res.ok) {
      const error = await res.text();
      throw new Error(`Brevo API Error: ${error}`);
    }

    return res.json();
  }

  // 🔹 OTP EMAIL
  async sendOtpEmail(to: string, otp: string) {
    const { subject, html } = otpTemplate(otp);
    return this.send(to, subject, html);
  }

  // 🔹 WELCOME EMAIL
  async sendWelcomeEmail(to: string, name: string) {
    const { subject, html } = welcomeTemplate(name);
    return this.send(to, subject, html);
  }

  // 🔹 PASSWORD EMAIL
  async sendPasswordEmail(to: string, name: string, password: string) {
    const { subject, html } = passwordTemplate(name, password);
    return this.send(to, subject, html);
  }
}