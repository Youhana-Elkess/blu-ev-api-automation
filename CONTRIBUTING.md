# Contributing

## Branch strategy

- `main` — protected, always green
- Feature branches: `feat/<description>`, `fix/<description>`, `refactor/<description>`
- PR into `main` requires CI to pass

## Local setup

```bash
npm ci
npx playwright install
npm t
```

## Before committing

1. Run `npm t` — all tests must pass
2. Run `npx tsc --noEmit` — no type errors
3. Check `.env` is NOT staged (`git status` should show it ignored)

## Test conventions

- Place tests in `tests/` matching the API domain (e.g. `tests/auth/login.spec.ts`)
- Use `@smoke`, `@regression` tags for selective CI runs
- Keep tests independent — no shared state
- Use fixtures from `tests/fixtures.ts` for setup

## Code review

- Every PR needs at least one approval
- Squash-merge into `main`
- Keep commits atomic
