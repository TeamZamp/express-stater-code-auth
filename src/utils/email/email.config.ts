import nodemailer from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

import { EnvironmentService } from "../../services/config-service/environment";
import { LoggerService } from "../../services/logger-service/logger";
import { verifyEmailTemplate } from "./template/verify.template";

type SendEmailOptions = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
};

export class EmailService {
  private static instance: EmailService;
  private readonly logger: ReturnType<LoggerService["withService"]>;
  private readonly envService: EnvironmentService;
  private readonly transporter: nodemailer.Transporter;
  private readonly verifyEmailTemplate = verifyEmailTemplate;

  private constructor() {
    this.logger = LoggerService.getInstance().withService("mail-service");
    this.envService = EnvironmentService.getInstance();
    this.transporter = this.createTransporter();
  }

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }

    return EmailService.instance;
  }

  private createTransporter(): nodemailer.Transporter {
    return nodemailer.createTransport({
      host: this.envService.get("SMTP_HOST"),
      port: this.envService.get("SMTP_PORT"),
      secure: this.envService.get("SMTP_SECURE"),
      auth: {
        user: this.envService.get("SMTP_USER"),
        pass: this.envService.get("SMTP_KEY"),
      },
    });
  }

  private getDefaultSender(): string {
    return `${this.envService.get("SMTP_USER_FROM")}`;
  }

  public async sendEmail({
    to,
    subject,
    html,
    text,
    from,
  }: SendEmailOptions): Promise<SMTPTransport.SentMessageInfo> {
    const sender = from ?? this.getDefaultSender();
    const htmlTemplate =
      html || this.verifyEmailTemplate("User", "https://example.com/verify");

    const info = await this.transporter.sendMail({
      from: sender,
      to,
      subject,
      html: htmlTemplate,
      text,
    });

    this.logger.info("Email sent successfully", {
      to,
      from: sender,
      subject,
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
      pending: info.pending,
      response: info.response,
    });

    return info;
  }
}
