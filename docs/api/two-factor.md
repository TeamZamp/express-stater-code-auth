# Two-Factor API

Routes are registered in [src/routes/2FA/2fa.route.ts](../../src/routes/2FA/2fa.route.ts:1).

These endpoints require a valid Bearer access token.

## `POST /api/v1/2fa/generate-secret`

Generates a TOTP secret, stores it on the user, and returns data for QR-code enrollment.

Handled by:
- `TwoFactorAuthController.generate2FASecret`

Example response:

```json
{
  "success": true,
  "message": "Two-factor secret generated successfully",
  "data": {
    "secret": "base32-secret",
    "otpauthUrl": "otpauth://...",
    "qrCodeDataUrl": "data:image/png;base64,..."
  }
}
```

What it does:
- loads authenticated user
- generates TOTP secret
- stores secret on user
- keeps `twoFactorEnabled = false` until verification succeeds

## `POST /api/v1/2fa/verify-code`

Validates the submitted TOTP code and enables 2FA.

Example body:

```json
{
  "code": "123456"
}
```

Handled by:
- `TwoFactorAuthController.verify2FACode`

What it does:
- checks the submitted code
- validates it against stored secret
- enables two-factor authentication on success

How to customize:
- require password re-entry before enrollment
- store trusted devices
- add backup codes
