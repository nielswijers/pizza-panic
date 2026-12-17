# Pizza Panic

Pizza Panic helps Tony's pizzeria staff take orders and track them through the kitchen and delivery, so that no pizza gets lost, stuck or arrives cold.

## Quick start

Requirements: Node.js 22.18 or later, [Vite+](https://viteplus.dev) (`vp`) and Docker.

```bash
vp install
vp run dev
```

`vp run dev` starts PostgreSQL in Docker, runs the database migrations and starts the server and the web app.

## Features

- Create an order with a customer, pizzas and a delivery address.
- Follow an order through the statuses received, in the oven, on the way and delivered, or burned.
- See all orders in an overview, filtered by status.
- Change the status of an order on its detail page.
- Spot orders that stay too long in the same status at a glance.
- See status changes on every open screen without refreshing.

The full scope, split into versions, is in the [PRD](docs/prd.md).

## Stack

TypeScript in a pnpm monorepo, built with Vite+.

- `apps/web` - React Router (CSR only), Tailwind CSS v4, shadcn/ui on Base UI, React Hook Form and Effect Atom.
- `apps/server` - Effect v4 with Effect RPC, PostgreSQL through Drizzle ORM.
- `packages/shared` - RPC contracts and Effect Schemas used by both apps.

More detail is in the [architecture](docs/architecture.md).

## Decisions and trade-offs

TBD

## Authentication

TBD

## At 10,000 orders per day

TBD

## Not done and why

TBD

## Development

| Command           | What it does                        |
| ----------------- | ----------------------------------- |
| `vp run dev`      | Start the database, server and web  |
| `vp check`        | Format, lint and type check         |
| `vp run -r test`  | Run the tests                       |
| `vp run -r build` | Build all apps and packages         |
| `vp run ready`    | Run check, test and build in one go |

## Use of AI

This project was co-created with an AI coding agent. Every prompt is recorded in [docs/prompt-history.md](docs/prompt-history.md), and the agent's instructions are in [AGENTS.md](AGENTS.md).
