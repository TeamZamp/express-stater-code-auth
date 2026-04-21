# Getting Started

## Requirements

- Bun
- Docker and Docker Compose
- MongoDB and Redis through Docker

## Installation

```bash
bun install
```

## Environment Setup

Copy `.env.example` to `.env`.

Current environment variables used by the codebase:

```env
DATABASE_URL=
JWT_SECRET_ACESS=
JWT_SECRET_REFRESH=
PORT=
NODE_ENV=
BCRYPT_SALT_ROUNDS=
APP_URL=
SMTP_KEY=
SMTP_HOST=
SMTP_PORT=
SMTP_SECURE=
SMTP_USER=
SMTP_USER_FROM=
REDIS_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=
```

Important:
- the code currently expects `JWT_SECRET_ACESS` with that spelling
- `APP_URL` is used to build verification and reset-password links
- `GOOGLE_CALLBACK_URL` must exactly match the callback URL configured in Google Cloud

## Start Local Dependencies

```bash
docker compose up -d
```

## Run in Development

```bash
bun run dev
```

## Build for Production

```bash
bun run build
```

## Run Production Build

```bash
bun run prod
```

## Run Tests

```bash
bun run test
```

## Common Local Flow

```bash
bun install
docker compose up -d
bun run dev
```

## Customization Tips

- Change `APP_URL` when your frontend or public API host changes
- Change `BCRYPT_SALT_ROUNDS` based on your security/performance needs
- Replace Brevo SMTP values with your own provider if needed
- Adjust Redis and Mongo connection strings for cloud infrastructure
