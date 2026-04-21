# Auth API

Routes are registered in [src/routes/auth/auth.route.ts](../../src/routes/auth/auth.route.ts:1).

## `POST /api/v1/auth/register`

Creates a new user and queues an email verification message.

Example body:

```json
{
  "name": "Ravi Kumar",
  "email": "ravi@example.com",
  "password": "secret123"
}
```

Handled by:
- `AuthController.register`

What it does:
- validates body with `registerSchema`
- normalizes email
- hashes password
- creates user
- signs verification token
- queues verification email
- returns public user payload

How to customize:
- add more user profile fields before `userModel.create(...)`
- change verification token lifetime
- change welcome/verification email template

## `GET /api/v1/auth/verify-email`

Marks the user email as verified.

Query:

```text
?token=<verification-token>
```

Handled by:
- `AuthController.verifyEmail`

## `POST /api/v1/auth/login`

Authenticates the user and returns an access token. Also sets the `refresh_token` cookie.

Example body:

```json
{
  "email": "ravi@example.com",
  "password": "secret123",
  "twoFactorCode": "123456"
}
```

Handled by:
- `AuthController.login`

What it does:
- validates body with `loginSchema`
- checks email and password
- blocks unverified users
- verifies TOTP code when 2FA is enabled
- signs access token
- signs refresh token
- sets refresh cookie

How to customize:
- change access token expiry from `"30m"`
- change refresh token expiry from `"7d"`
- add device tracking or login audit logging

## `POST /api/v1/auth/resend-verification`

Resends the verification email for users who are not yet verified.

## `POST /api/v1/auth/refresh-token`

Uses the `refresh_token` cookie to mint a new access token and refresh token.

Handled by:
- `AuthController.refreshHandeller`

## `POST /api/v1/auth/logout`

Invalidates the refresh flow by incrementing the user `tokenVersion` and clearing the cookie.

Handled by:
- `AuthController.logout`

## `POST /api/v1/auth/forgot-password`

Creates a password reset token, stores a hashed version in the user record, and queues a password reset email.

## `POST /api/v1/auth/reset-password`

Resets the password using a valid reset token.

Accepted request shape:

```json
{
  "token": "token-from-email",
  "email": "ravi@example.com",
  "newPassword": "newsecret123"
}
```

## Key Functions in `AuthController`

### `register(req, res)`

Registers a user and queues verification email.

### `verifyEmail(req, res)`

Consumes verification token and marks email as verified.

### `login(req, res)`

Checks credentials, optional 2FA, and returns auth payload.

### `resendVerificationEmail(req, res)`

Queues another verification email.

### `refreshHandeller(req, res)`

Refreshes access and refresh tokens from the cookie.

### `logout(req, res)`

Revokes future refresh usage by bumping token version.

### `forgotPassword(req, res)`

Creates a short-lived reset token and queues email.

### `resetPassword(req, res)`

Validates reset token and updates password.
