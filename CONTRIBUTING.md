# Contributing

Thanks for contributing to this project.

This repository is intended to grow as an open-source auth service, so consistency matters as much as correctness.

## Branching Strategy

- `qa` is the active integration branch
- `main` is the protected release branch
- start new work from the latest `qa`
- open PRs back into `qa` unless a maintainer asks for something else
- maintainers promote validated `qa` changes into `main`

## Recommended Contribution Flow

### 1. Sync your local `qa`

```bash
git checkout qa
git pull origin qa
```

### 2. Create a feature branch

```bash
git checkout -b feat/your-change-name
```

### 3. Make changes

Please follow these project conventions:
- preserve the modular folder structure
- use the shared custom logger instead of `console.log`
- use `ApiError` for expected application errors
- use `ResponseHandeller` for successful responses
- keep routes declarative and controllers focused
- move reusable logic into services
- use queues for async side effects like email delivery
- add or update docs when behavior changes

### 4. Validate before push

Always run:

```bash
bunx tsc --noEmit
bun run test
bun run build
```

Do not push code that fails any of the above.

### 5. Open a PR into `qa`

Your PR should include:
- what changed
- why it changed
- any env changes
- any route or response-shape changes
- screenshots or sample payloads if docs or API behavior changed

## Code Style Expectations

- keep code TypeScript-first and typed
- prefer clear names over clever shortcuts
- avoid duplicating business logic across controllers
- keep logs structured and useful
- avoid breaking response shapes without documenting it
- keep new folders aligned with existing architecture

## Logger Rule

Always prefer the shared logger:

```ts
const logger = LoggerService.getInstance().withService("your-module");
```

Avoid:

```ts
console.log("debug");
```

## Documentation Rule

If you change:
- routes
- response formats
- environment variables
- services
- worker behavior

then update the docs in `docs/` and any relevant examples.

## Testing Rule

If you add or modify route behavior:
- update or add route tests

If you add reusable service logic:
- add focused tests when practical

## Folder Structure Rule

Keep responsibilities separated:
- `routes/` for route registration
- `controller/` for HTTP orchestration
- `services/` for reusable business/infrastructure logic
- `middleware/` for Express middleware
- `utils/` for helpers and shared formatting
- `queues/` for producers
- `worker/` for consumers

## Pull Request Checklist

- I branched from the latest `qa`
- I ran `bunx tsc --noEmit`
- I ran `bun run test`
- I ran `bun run build`
- I updated docs where needed
- I used the shared logger where appropriate
- I kept the folder structure consistent
- I did not introduce unrelated formatting noise

## Areas That Are Great for Contribution

- more tests
- stronger integration tests
- admin flows
- account linking
- session/device management
- backup codes for 2FA
- better user profile endpoints
- more queue workers
- Docker and deployment improvements
