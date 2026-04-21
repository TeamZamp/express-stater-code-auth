# Request Lifecycle

## High-Level Flow

1. Request enters [src/app/app.ts](../../src/app/app.ts:1)
2. General middleware runs
3. General rate limit is applied
4. Request is routed under `/api/v1`
5. Feature route applies any route-specific middleware
6. Controller method handles the request
7. Services perform validation, database, JWT, email, Redis, or queue work
8. `ResponseHandeller` formats successful responses
9. Any thrown error goes to [src/middleware/error.middleware.ts](../../src/middleware/error.middleware.ts:1)
10. `ApiError` or normalized errors are returned as JSON

## Authenticated Flow

1. `authMiddleware.protect` reads the `Authorization` header
2. `JWTService.verifyAccessToken()` validates the token
3. `AuthMiddleware` loads the user from the database
4. Token version and role checks are applied
5. Decoded user data is attached to `req.user`
6. Controller reads `req.user`

## Refresh Token Flow

1. Client sends `refresh_token` cookie
2. Auth controller or `authMiddleware.protectRefresh` reads the cookie
3. `JWTService.verifyRefreshToken()` validates it
4. Token version is checked against the user document
5. New access and refresh tokens are issued

## Async Email Flow

1. Controller creates a job with `addSendEmailJob()`
2. Job is stored in BullMQ using Redis
3. Worker in `src/worker/sendEmail/sendEmail.worker.ts` consumes the job
4. Worker builds the final email HTML
5. `EmailService.sendEmail()` sends the mail

## Error Flow

- Controllers and middleware throw `ApiError`
- Validation errors may also come from Zod
- `errorHandeller` normalizes the error
- The client receives:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```
