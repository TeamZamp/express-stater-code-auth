# API Overview

Base path:

```text
/api/v1
```

## Available API Areas

- [Auth API](auth.md)
- [User API](user.md)
- [Google OAuth API](google-oauth.md)
- [Two-Factor API](two-factor.md)

## Success Response Shape

Most successful responses are returned through `ResponseHandeller`:

```json
{
  "success": true,
  "message": "Operation completed",
  "data": {}
}
```

Auth responses may include token and user payloads:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "access_token": "token",
    "user": {}
  }
}
```

## Error Response Shape

Errors are normalized by the global error middleware:

```json
{
  "success": false,
  "message": "Something went wrong",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email"
    }
  ]
}
```
