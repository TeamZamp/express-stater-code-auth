# Auth Service

An open-source authentication service template built with `Bun`, `Express`, `TypeScript`, `MongoDB`, `Redis`, and `BullMQ`.

This repository is structured as a modular auth backend with:

- email/password registration and login
- refresh-token based session renewal
- email verification and password reset flows
- Google OAuth login
- two-factor authentication with TOTP
- Redis-backed background jobs for email delivery
- shared response, error, logging, and validation patterns

## Highlights

- Modular folder structure with controllers, routes, middleware, services, queues, workers, and utilities
- Strong environment validation through Zod
- Centralized API error formatting
- Custom Winston-based logger with service scoping
- BullMQ queue + worker setup for async email delivery
- Jest route tests and GitHub Actions CI on `qa` and `main`

## Documentation

Start here:

- [Docs Index](docs/README.md)
- [Getting Started](docs/getting-started/setup.md)
- [Project Structure](docs/architecture/project-structure.md)
- [API Reference](docs/api/README.md)
- [Services and Utilities](docs/modules/README.md)
- [Queues and Workers](docs/queues-workers.md)
- [Testing and CI](docs/testing-ci.md)
- [Contributing Guide](CONTRIBUTING.md)

## Quick Start

### 1. Install dependencies

```bash
bun install
```

### 2. Create environment file

Copy `.env.example` to `.env` and fill in your own values.

Important: the current code expects `JWT_SECRET_ACESS` and `JWT_SECRET_REFRESH`.

### 3. Start infrastructure

```bash
docker compose up -d
```

### 4. Run the app

```bash
bun run dev
```

### 5. Run tests

```bash
bun run test
```

## Available Scripts

- `bun run dev`: run the app in watch mode
- `bun run build`: build production output into `dist/`
- `bun run start`: build and run the production bundle
- `bun run prod`: run the built app with `NODE_ENV=production`
- `bun run test`: run Jest route tests
- `bun run test:build`: compile source for Jest into `.jest-dist`
- `bun run test:clean`: remove the generated `.jest-dist` folder

## Runtime Overview

Application startup begins in [index.ts](index.ts:1):

- validates environment
- connects to MongoDB
- starts BullMQ workers
- starts the Express server

The HTTP app is configured in [src/app/app.ts](src/app/app.ts:1):

- JSON and URL-encoded body parsing
- cookie parsing
- general rate limiting
- `/api/v1` route mounting
- global error handling

## Main Features

### Authentication

- `POST /api/v1/auth/register`
- `GET /api/v1/auth/verify-email`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/resend-verification`
- `POST /api/v1/auth/refresh-token`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`

### Google OAuth

- `GET /api/v1/auth/google/start`
- `GET /api/v1/auth/google/callback`

### Two-Factor Authentication

- `POST /api/v1/2fa/generate-secret`
- `POST /api/v1/2fa/verify-code`

### User

- `GET /api/v1/user/profile`

## Engineering Conventions

- Use the shared logger instead of `console.log`
- Prefer `ApiError` for application errors
- Prefer `ResponseHandeller` for consistent success payloads
- Keep controllers thin and move reusable logic into services
- Use queues for async work like email delivery
- Keep route registration centralized in `src/routes/index.ts`

## Branching and Collaboration

This repository uses `qa` as the active integration branch and `main` as the protected release branch.

Contributor workflow:

- branch from the latest `qa`
- open PRs back into `qa`
- make sure build and tests pass before pushing
- maintainers promote validated `qa` changes into `main`

Details are in [CONTRIBUTING.md](CONTRIBUTING.md).
