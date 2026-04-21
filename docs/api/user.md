# User API

Routes are registered in [src/routes/user/user.route.ts](../../src/routes/user/user.route.ts:1).

## `GET /api/v1/user/profile`

Returns the authenticated user profile extracted from JWT-authenticated request context.

Protection:
- `authMiddleware.protect`
- `authMiddleware.authorize("user")`

Handled by:
- `UserController.getProfile`

Example response:

```json
{
  "success": true,
  "message": "Profile fetched successfully",
  "data": {
    "user": {
      "userId": "user-id",
      "email": "ravi@example.com",
      "role": "user"
    }
  }
}
```

How to customize:
- load the full user document instead of returning JWT-derived fields
- add avatar, preferences, linked providers, or account metadata
- create admin-only profile variants using `authorize("admin")`
