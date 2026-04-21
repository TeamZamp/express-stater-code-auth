# Services

## EnvironmentService

File:
- [src/services/config-service/environment.ts](../../src/services/config-service/environment.ts:1)

Main functions:
- `getInstance()`: singleton access
- `get(key)`: returns typed environment values

What it does:
- validates env values with Zod
- fails fast on bad configuration

How to modify:
- add new env keys to the schema
- update `.env.example`
- update `EnvSchema` type

## LoggerService

File:
- [src/services/logger-service/logger.ts](../../src/services/logger-service/logger.ts:1)

Main functions:
- `getInstance()`
- `info(message, meta?)`
- `warn(message, meta?)`
- `error(message, meta?)`
- `debug(message, meta?)`
- `withService(service)`

Use case:
- always prefer this over `console.log`
- use `withService("your-module")` for scoped logs

Example:

```ts
const logger = LoggerService.getInstance().withService("custom-module");
logger.info("Module initialized", { feature: "example" });
```

## DatabaseService

File:
- [src/services/db-service/db.ts](../../src/services/db-service/db.ts:1)

Main functions:
- `getInstance()`
- `connect()`
- `getModel(modelName)`

Use case:
- central place to connect MongoDB
- typed model access through registry

Example:

```ts
const userModel = DatabaseService.getInstance().getModel("User");
```

## JWTService

File:
- [src/services/jwt/jwtService.ts](../../src/services/jwt/jwtService.ts:1)

Main functions:
- `signAccessToken(payload, expiresIn?)`
- `signRefreshToken(payload, expiresIn?)`
- `verifyAccessToken(token)`
- `verifyRefreshToken(token)`
- `decodeToken(token)`

How to customize:
- change expiry defaults
- add more claims to payload
- split token audiences if you add more clients

## RateLimitService

File:
- [src/services/rate-limit/rate-limit.ts](../../src/services/rate-limit/rate-limit.ts:1)

Main functions:
- `getAuthRateLimit()`
- `getGeneralRateLimit()`

How to customize:
- raise or lower request limits
- use Redis-backed storage for distributed rate limits

## RedisClientService

File:
- [src/services/redis/client.ts](../../src/services/redis/client.ts:1)

Main functions:
- `getInstance()`
- `connect()`
- `getClient()`
- `disconnect()`

Use case:
- provides a shared Redis connection for BullMQ and future caching/session use cases

## BullMQService

File:
- [src/services/Bullmq/bullMq.ts](../../src/services/Bullmq/bullMq.ts:1)

Main functions:
- `createQueue(name, options?)`
- `createWorker(name, processor, options?)`
- `createQueueEvents(name, options?)`
- `getQueue(name)`
- `addJob(queueName, jobName, data, options?)`
- `closeAll()`

How to customize:
- add more queues by feature
- tune retry/backoff options
- add job metrics or dead-letter behavior

## TwoFactorAuthService

File:
- [src/services/twoFactorAuth/twoFactor.ts](../../src/services/twoFactorAuth/twoFactor.ts:1)

Main functions:
- `generate2FASecret(userEmail)`
- `verify2FACode(token, secret)`
- `assertValid2FACode(token, secret)`

Use case:
- creates TOTP secrets and enrollment QR codes
- validates time-based one-time passwords
