# Project Structure

## Top Level

```text
src/
  app/
  controller/
  db/
  middleware/
  queues/
  routes/
  services/
  types/
  utils/
  worker/
tests/
docs/
index.ts
```

## Structure by Responsibility

### `src/app`

Application bootstrap for the Express app.

- [src/app/app.ts](../../src/app/app.ts:1)

### `src/controller`

HTTP request handlers grouped by feature.

- `auth/`
- `googleOauth/`
- `2FA/`
- `user/`

### `src/db`

Database model registry and Mongoose models.

- [src/db/index.ts](../../src/db/index.ts:1)
- [src/db/models/user.model.ts](../../src/db/models/user.model.ts:1)

### `src/middleware`

Cross-cutting HTTP middleware.

- auth middleware
- error middleware

### `src/queues`

Queue definitions and job producers.

### `src/routes`

Feature routers and central route mounting.

### `src/services`

Core infrastructure and reusable business services.

- environment
- database
- logger
- jwt
- redis
- bullmq
- rate limit
- two-factor auth

### `src/utils`

Reusable helpers such as:
- API error handling
- async wrappers
- response formatting
- bcrypt helpers
- email configuration and templates

### `src/worker`

Background workers that process BullMQ jobs.

### `tests`

Jest route tests.

### `docs`

Project documentation for contributors and consumers.

## Design Principles

- Keep routes thin and declarative
- Keep controllers focused on HTTP orchestration
- Put shared logic into services
- Put background processing into queues and workers
- Keep responses and errors consistent across the app
- Use logger scoping to make logs searchable and maintainable
