import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { ERRORMESSAGE } from 'src/common/constants/error.message';

@Injectable()
export class MailService {
  private transporter;

  constructor(private configService: ConfigService) {
    if (!this.configService.get<string>('SMTP_HOST')) {
      throw new Error(ERRORMESSAGE.SMTPCONNFAILED);
    }
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('SMTP_HOST'),
      port: Number(this.configService.get<string>('SMTP_PORT')),
      secure: false,
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });
  }
  async sendMail(to: string, subject: string, html: string) {
    await this.transporter.sendMail({
      from: `<${this.configService.get('EMAIL_FROM')}>`,
      to,
      subject,
      html,
    });
  }
  async sendVerificationEmail(email: string, link: string) {
    return this.sendMail(
      email,
      'Verify Your Email',
      `<h2>Click below to verify:</h2>
     <a href="${link}">Verify Email</a>`,
    );
  }
  async sendResetPassword(email: string, resetUrl: string) {
    return this.sendMail(
      email,
      'Reset Your Password',
      `<h2>Reset Your Password</h2>
     <p>you requested password reset.click on the below link to reset the password</p>
     <a href="${resetUrl}">Reset Your Password</a>`,
    );
  }
}
