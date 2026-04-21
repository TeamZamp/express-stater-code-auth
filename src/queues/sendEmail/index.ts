import type { JobsOptions } from "bullmq";

import { bullMQService } from "../../services/Bullmq/bullMq";

export const SEND_EMAIL_QUEUE = "send-email";
export const SEND_EMAIL_JOB = "send-email-job";

export type SendEmailJobType =
  | "verification-mail"
  | "password-reset"
  | "default";

export type SendEmailJobData = {
  type: SendEmailJobType;
  to: string;
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  payload?: {
    name?: string;
    verificationLink?: string;
    resetLink?: string;
  };
};

const sendEmailQueue = bullMQService.createQueue(SEND_EMAIL_QUEUE, {
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 3000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

bullMQService.createQueueEvents(SEND_EMAIL_QUEUE);

export const addSendEmailJob = (
  data: SendEmailJobData,
  options?: JobsOptions,
) => {
  return sendEmailQueue.add(SEND_EMAIL_JOB, data, options);
};

export { sendEmailQueue };
