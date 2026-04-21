# Utilities

## BcryptService

File:
- [src/utils/bcrypt/hash.ts](../../src/utils/bcrypt/hash.ts:1)

Main functions:
- `hashPassword(password)`
- `comparePassword(password, hash)`

Use case:
- password hashing and verification

## EmailService

File:
- [src/utils/email/email.config.ts](../../src/utils/email/email.config.ts:1)

Main functions:
- `sendEmail({ to, subject, html, text?, from? })`

Use case:
- central SMTP mail sender
- shared by workers or direct mail flows

## Email Templates

Files:
- [src/utils/email/template/verify.template.ts](../../src/utils/email/template/verify.template.ts:1)
- [src/utils/email/template/passwordReset.template.ts](../../src/utils/email/template/passwordReset.template.ts:1)

How to customize:
- change branding
- change call-to-action copy
- add organization footer and support links

## ApiError

File:
- [src/utils/handellers/apiError.ts](../../src/utils/handellers/apiError.ts:1)

Use case:
- represent expected application errors with status code and field details

Example:

```ts
throw new ApiError(400, "Validation failed", [
  { field: "email", message: "Email is required" },
]);
```

## asyncHandeller

File:
- [src/utils/handellers/asyncHandeller.ts](../../src/utils/handellers/asyncHandeller.ts:1)

What it does:
- wraps async Express handlers
- forwards rejected promises to the global error middleware

## ResponseHandeller

File:
- [src/utils/handellers/responseHandeller.ts](../../src/utils/handellers/responseHandeller.ts:1)

Main functions:
- `success(res, message, data?, statusCode?)`
- `created(res, message, data?)`
- `login(res, message, data)`
- `refresh(res, message, data)`
- `logout(res, message?)`

Use case:
- keeps success payloads consistent across all endpoints
