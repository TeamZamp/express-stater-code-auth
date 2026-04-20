import type { Job } from "bullmq";

import {
  SEND_EMAIL_QUEUE,
  type SendEmailJobData,
} from "../../queues/sendEmail";
import { bullMQService } from "../../services/Bullmq/bullMq";
import { LoggerService } from "../../services/logger-service/logger";
import { EmailService } from "../../utils/email/email.config";
import { ApiError } from "../../utils/handellers/apiError";
import { sendVerificationMailTemplate } from "../../utils/email/template/verify.template";

const logger = LoggerService.getInstance().withService("send-email-worker");

const buildEmailHtml = (jobData: SendEmailJobData): string => {
  if (jobData.type === "verification-mail") {
    const name = jobData.payload?.name;
    const verificationLink = jobData.payload?.verificationLink;

    if (!name || !verificationLink) {
      throw new ApiError(500, "Missing verification email payload", [
        {
          field: "payload",
          message: "Verification email requires name and verificationLink",
        },
      ]);
    }

    return sendVerificationMailTemplate(name, verificationLink);
  }

  if (!jobData.html) {
    throw new ApiError(500, "Missing email html content", [
      {
        field: "html",
        message: "Email html is required for default email jobs",
      },
    ]);
  }

  return jobData.html;
};

export const sendEmailWorker = bullMQService.createWorker<SendEmailJobData>(
  SEND_EMAIL_QUEUE,
  async (job: Job<SendEmailJobData>) => {
    logger.info("Processing send email job", {
      jobId: job.id,
      to: job.data.to,
      subject: job.data.subject,
    });

    await EmailService.getInstance().sendEmail({
      to: job.data.to,
      from: job.data.from,
      subject: job.data.subject,
      text: job.data.text,
      html: buildEmailHtml(job.data),
    });

    logger.info("Send email job processed", {
      jobId: job.id,
      to: job.data.to,
    });
  },
  {
    concurrency: 5,
  },
);
