# Queues and Workers

## Why Queues Are Used

The project uses BullMQ so slow or failure-prone tasks do not block HTTP requests.

Current async use case:
- email sending

## Queue Definition

File:
- [src/queues/sendEmail/index.ts](../src/queues/sendEmail/index.ts:1)

Exports:
- `SEND_EMAIL_QUEUE`
- `SEND_EMAIL_JOB`
- `SendEmailJobType`
- `SendEmailJobData`
- `addSendEmailJob(data, options?)`
- `sendEmailQueue`

Supported job types:
- `verification-mail`
- `password-reset`
- `default`

Example:

```ts
await addSendEmailJob({
  type: "verification-mail",
  to: "ravi@example.com",
  subject: "Verify your email",
  payload: {
    name: "Ravi",
    verificationLink: "http://localhost:3000/api/v1/auth/verify-email?token=...",
  },
});
```

## Worker

File:
- [src/worker/sendEmail/sendEmail.worker.ts](../src/worker/sendEmail/sendEmail.worker.ts:1)

What it does:
- consumes send-email jobs
- builds email HTML from job type
- uses `EmailService` to send email

## Worker Bootstrap

File:
- [src/worker/index.ts](../src/worker/index.ts:1)

Function:
- `startWorkers()`

Called from:
- [index.ts](../index.ts:1)

## How to Add a New Queue

1. Create a queue module in `src/queues/<feature>/`
2. Define job name, data type, and producer helper
3. Create a worker in `src/worker/<feature>/`
4. Register worker import from `src/worker/index.ts`
5. Document job payload and retry behavior

## Good Practices

- keep job payloads explicit and typed
- keep workers idempotent where possible
- prefer retries for transient failures
- log queue and worker events with scoped logger instances
