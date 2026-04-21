# Middleware

## Auth Middleware

File:
- [src/middleware/auth.middleware.ts](../../src/middleware/auth.middleware.ts:1)

Main functions:
- `protect`
- `protectRefresh`
- `authorize(...roles)`

### `protect`

Reads `Authorization: Bearer <token>` and:
- verifies access token
- checks DB user
- validates token version
- attaches `req.user`

### `protectRefresh`

Reads `refresh_token` cookie and:
- verifies refresh token
- checks DB user
- validates token version
- attaches `req.user`

### `authorize(...roles)`

Checks `req.user.role` against allowed roles.

Example:

```ts
router.get(
  "/admin",
  authMiddleware.protect,
  authMiddleware.authorize("admin"),
  handler,
);
```

## Error Middleware

File:
- [src/middleware/error.middleware.ts](../../src/middleware/error.middleware.ts:1)

What it does:
- normalizes `ApiError`
- converts `ZodError` to HTTP 400 responses
- logs request failure details
- hides stack traces outside development
