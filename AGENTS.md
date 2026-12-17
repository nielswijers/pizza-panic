# Agent instructions

## Project

Pizza Panic lets Tony's pizzeria staff take orders and track them through the kitchen and delivery. The PRD defines what to build.

Use pnpm through Vite+ (`vp`). Docs: `node_modules/vite-plus/docs`.

## Language

- Communicate with the developer in Dutch.
- Write code, documentation, tests, and commit messages in English.
- Write user-facing text in Dutch.

## Repository layout

- `apps/server` - backend, RPC in Effect.
- `apps/web` - internal staff UI, a React Router app with CSR only.
- `packages/shared` - RPC contracts and shared logic. Types used by more than one package live here.
- `docs` - case brief, PRD, architecture and prompt history.

## Vite+

- Import test APIs from `vite-plus/test`, not from `vitest`.
- Run TypeScript files with `vpx <file>`. Do not add `tsx` or `ts-node`.

## Quality checks

Run `vp run ready` (check, test, build) before finishing. It must pass.

## Pull requests

- Use conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, ...). The pull request title is the squash commit on main.
- Every pull request appends the prompts used for it to `docs/prompt-history.md`.

## Taste

- Edit markdown only when asked. Never edit `docs/case-pizza-panic.md`. Only append to `docs/prompt-history.md`, never change existing entries.
- Do not add tests unless asked. Existing tests still have to pass.
- Prefer reusing code that already exists. Do not pull a helper into a new file for a single call site. Keep the code next to the only place that uses it until a second caller needs it. Large files are ok, but keep exports to a minimum.

## Documentation

Read the relevant doc before working in that area. The PRD and architecture win when they disagree with the code; say so in the reply.

- [PRD](docs/prd.md) - product requirements and scope
- [Architecture](docs/architecture.md) - applications, packages, boundaries and dependencies
- [Case](docs/case-pizza-panic.md) - original brief, reference only
