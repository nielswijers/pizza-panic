# Architecture

## Overview

- `apps/web` - React Router app with CSR only. Talks to the server only through Effect Atom on the RPC client.
- `apps/server` - Effect v4 server that serves the Effect RPC routes and owns the database.
- `packages/shared` - RPC contracts, Effect Schemas and logic both sides need, such as the order statuses and stuck thresholds.

`web` and `server` depend on `shared`. `web` never imports from `server`, and `shared` imports from neither.

## Stack

- Language: TypeScript
- Runtime: Node.js locally, Cloudflare Worker in production (v3)
- Monorepo and tooling: pnpm workspaces, Vite+
- Frontend: React, React Router (CSR)
- UI: Tailwind CSS v4, shadcn/ui on Base UI
- Forms: React Hook Form with the Effect resolver
- Client state and data fetching: Effect Atom with `AtomRpc` for RPC queries, mutations and the live updates stream
- Backend and API: Effect v4, Effect RPC with a stream for live updates
- Live updates: via PubSub
- Validation: Effect Schema
- Database: PostgreSQL with Drizzle ORM, Docker Compose locally
- Tests: Vitest
- Infrastructure (v3): Alchemy on Cloudflare (static assets, Worker, Durable Object), Neon via Hyperdrive
