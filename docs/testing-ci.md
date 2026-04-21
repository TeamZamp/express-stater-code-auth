# Testing and CI

## Local Testing

This repository currently includes Jest route tests.

Commands:

```bash
bun run test
```

Supporting commands:

```bash
bun run test:clean
bun run test:build
bun run test:routes
```

## Generated Test Build

Jest compiles source code into `.jest-dist/` before running tests.

Notes:
- `.jest-dist` is temporary
- `.jest-dist` is ignored by Git
- `bun run test:build` cleans it before rebuilding

## Current Test Coverage

Route wiring coverage exists for:
- auth routes
- user routes
- Google OAuth routes
- 2FA routes
- root route mounting

## CI

GitHub Actions workflow:
- [.github/workflows/ci.yml](../.github/workflows/ci.yml:1)

Runs on:
- pushes to `qa`
- pushes to `main`
- pull requests targeting `qa`
- pull requests targeting `main`

Checks:
- `bun install --frozen-lockfile`
- `bunx tsc --noEmit`
- `bun run test`

## Recommended Future Test Expansion

- controller tests
- service tests
- middleware tests
- integration tests with test containers
- email worker tests
- auth token lifecycle tests
