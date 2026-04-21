# Controllers

Controllers live in `src/controller` and are responsible for:
- validating incoming request intent
- orchestrating services
- sending structured HTTP responses

## AuthController

File:
- [src/controller/auth/auth.controller.ts](../../src/controller/auth/auth.controller.ts:1)

Public handlers:
- `register`
- `verifyEmail`
- `login`
- `resendVerificationEmail`
- `refreshHandeller`
- `logout`
- `forgotPassword`
- `resetPassword`

When extending this controller:
- keep repeated business logic in services
- keep response shape inside `ResponseHandeller`
- keep controller logic focused on request orchestration

## GoogleOAuthController

File:
- [src/controller/googleOauth/oauth.controller.ts](../../src/controller/googleOauth/oauth.controller.ts:1)

Public handlers:
- `googleAuthStart`
- `googleAuthCallback`

## TwoFactorAuthController

File:
- [src/controller/2FA/2fa.controller.ts](../../src/controller/2FA/2fa.controller.ts:1)

Public handlers:
- `generate2FASecret`
- `verify2FACode`

## UserController

File:
- [src/controller/user/user.controller.ts](../../src/controller/user/user.controller.ts:1)

Public handlers:
- `getProfile`
