# Pizza Panic

Pizza Panic helps Tony's pizzeria staff take orders and track them through the kitchen and delivery, so that no pizza gets lost, stuck or arrives cold.

The pizzas are inspired by the story of [Dirty Tony](https://npo.nl/start/serie/dirty-tony/afleveringen).

## Quick start

Requirements: Node.js 22.18 or later, [Vite+](https://viteplus.dev) (`vp`) and [Docker](https://www.docker.com/get-started/).

```bash
vp install
docker compose up -d --wait
vp run dev
```

The first time, run the seed once, in a second terminal and after the server has started. Without it the app has no couriers, so orders cannot be assigned and the courier screen is empty. It adds the twelve couriers and some example orders:

```bash
vp run seed
```

## Features

- Create an order with a customer, pizzas and a delivery address.
- Follow an order through the statuses received, in the oven, on the way and delivered, or burned.
- See all orders in an overview, filtered by status.
- Change the status of an order on its detail page.
- Spot orders that stay too long in the same status at a glance.
- See status changes on every open screen without refreshing.
- Kitchen screen with four ovens and a bake queue. Burned orders go back into the queue.
- Courier screen for twelve couriers. A baked order is assigned to a courier automatically, and each courier only sees their own orders.
- Overview for Tony with counts per status, stuck orders and the occupancy of ovens and couriers.

The full scope, split into versions, is in the [PRD](docs/prd.md).

## Stack

TypeScript in a pnpm monorepo, built with Vite+.

- `apps/web` - React Router (CSR only), Tailwind CSS v4, shadcn/ui on Base UI, React Hook Form and Effect Atom.
- `apps/server` - Effect v4 with Effect RPC, PostgreSQL through Drizzle ORM.
- `packages/shared` - RPC contracts and Effect Schemas used by both apps.

More detail is in the [architecture](docs/architecture.md).

## Decisions and trade-offs

- **Live updates with a stream over RPC.** The server publishes to a `PubSub` after every order change, and an RPC stream sends a "something changed" signal to every open screen. Screens refetch what they show. This is simpler than pushing diffs and cannot drift out of sync. It is lower on complexity than websockets and faster than polling.
- **Effect end to end.** Effect RPC contracts live in `packages/shared`, so the web app and the server cannot disagree about types. Effect Atom on the web side handles queries, mutations and the stream.
- **PostgreSQL with Drizzle.** Orders must survive a refresh and the data is relational (orders, items, ovens, couriers). Docker Compose keeps the local setup to one command.
- **Automatic assignment.** A baked order goes to the courier with the fewest open orders, so the staff does not have to pick.
- **Stuck signal from shared logic.** `getStuckSignal` lives in `packages/shared` so every screen shows the same warning (from 80% of the limit) and stuck state (from 100%). Limits are 10 minutes for received, 15 for in the oven and 30 for on the way.
- **One oven slot per order, not per pizza.** An order goes into the oven as a whole, so all its pizzas bake together. Normally you would track this per pizza, but Tony has very large ovens and this keeps the model simple.
- **No "in the oven" on the status picker.** On the order detail page staff cannot set an order to "in the oven" by hand. That status comes from the kitchen screen, where an oven is actually assigned, so an order can never be "in the oven" without being in one.
- **Filters in the URL.** The status filter is stored in the search params, so a filtered overview can be linked to.

## Authentication

Not built. Anyone with the URL has every role. This is how I would add it:

1. Sign-in with [Better Auth](https://www.better-auth.com) and sessions in HTTP-only cookies, backed by PostgreSQL through the Drizzle adapter. Staff accounts are created by Tony, so there is no sign-up.
2. Each location is a Better Auth organization, and each staff member is a member with a role: `owner`, `order_taker`, `kitchen` or `courier`. Tony is the `owner` of every location, and other staff are only a member of their own location. A courier member is linked to one courier row.
3. An Effect RPC middleware that reads the session and provides the current user, the active location and the member role. Each procedure declares the permission it needs, so the "Can't do" column of the [PRD](docs/prd.md) is enforced on the server and not only hidden in the UI.
4. Courier procedures filter on the signed-in courier instead of a courier id sent by the client.

### Role-based access control (RBAC)

Access is based on roles, and permissions are managed through the Better Auth [organization plugin](https://www.better-auth.com/docs/plugins/organization). Each RPC procedure declares the permission it needs, and each role is a fixed set of permissions. The roles and what they can do follow the "Can do" and "Can't do" columns of the [PRD](docs/prd.md).

## At 10,000 orders per day

Assumption: this volume means Tony has grown to multiple locations, each with its own ovens and couriers.

In the current solution the database will certainly be overloaded. Every change notifies every open screen, and every screen refetches, including a count over a table that keeps growing. These are the solutions, in order of impact:

1. **Events say what changed.** An event carries the changed order, so a screen updates it directly and nothing is refetched. This removes most of the queries, including the counts.
2. **Events per location and per screen.** Every order belongs to a location, and events are separated per location. Within a location only the screens that show the changed data are notified. Staff see their own location and Tony sees all of them.
3. **Cheaper queries.** An index on location, status and time, cursor pagination instead of offset, and counts per location instead of over the whole table.
4. **Archive.** Delivered orders move to an archive after a day, so the table the screens use stays small.
5. **An event source per location.** Consider a separate event source for each location, such as a Durable Object, instead of the in-memory `PubSub` of one server process.

## Not done and why

The v3 items in the [PRD](docs/prd.md).

- Sign-in and roles (see above). The scope was already large and it does not change the order flow.
- Tests. The app is small enough to test by hand for now, and this saved time.
- Best practices such as error tracking, logging and analytics. The app is not going to production, see below.

### Before going to production

If this went to production and development continued, this is what I would do first:

- Add error tracking.
- Add application logging.
- Add analytics.
- Add domain logic and tests in the server, so the application cannot end up in a broken state and later changes do not break it.
- Add a small Playwright smoke test for the most important flows.
- Consider health monitoring to check that the application keeps running.

## Way of working

This is how I worked on this assignment:

- I started with planning. I wrote the [PRD](docs/prd.md) with the scope per version, the [architecture](docs/architecture.md) with the structure and boundaries, and [AGENTS.md](AGENTS.md) with the rules for the AI agent.
- I built the features step by step. Each feature was a small change in its own pull request, in the order of the PRD.
- At the end I did a small cleanup round to put the repository in a state that is ready for further development.

## Use of AI

This project was co-created with an AI coding agent. Every prompt is recorded in [docs/prompt-history.md](docs/prompt-history.md), and the agent's instructions are in [AGENTS.md](AGENTS.md).
