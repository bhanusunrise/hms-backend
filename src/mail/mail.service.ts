import { Injectable, UseGuards } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { otpTemplate } from './templates/otp.template';
import { welcomeTemplate } from './templates/welcome.template';
import { passwordTemplate } from './templates/password.template';
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Injectable()
export class MailService {
  constructor(private readonly mailerService: MailerService) {}

  private async send(to: string, subject: string, html: string) {
    return this.mailerService.sendMail({
      to,
      subject,
      html,
    });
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