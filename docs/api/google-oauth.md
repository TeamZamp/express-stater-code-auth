# Google OAuth API

Routes are registered in [src/routes/googleOauth/oauth.routre.ts](../../src/routes/googleOauth/oauth.routre.ts:1).

## `GET /api/v1/auth/google/start`

Redirects the user to Google’s OAuth consent screen.

Handled by:
- `GoogleOAuthController.googleAuthStart`

What it does:
- creates Google OAuth client
- generates auth URL
- redirects browser to Google

## `GET /api/v1/auth/google/callback`

Consumes Google authorization code and logs the user in.

Handled by:
- `GoogleOAuthController.googleAuthCallback`

What it does:
- reads `code` from query string
- exchanges code for Google tokens
- verifies Google `id_token`
- finds or creates a local user
- generates a random local password for new Google users
- issues access and refresh tokens
- sets refresh cookie

How to customize:
- add provider-specific profile fields
- store Google subject ID
- support linking Google accounts to existing local users

Important:
- `GOOGLE_CALLBACK_URL` must match exactly
- the local route path and the Google Cloud configured redirect URL must be identical
