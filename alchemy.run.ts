import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  providers as cloudflare,
  DurableObject,
  Hyperdrive,
  Website,
  Worker,
} from "@alchemy.run/cloudflare";
import { Container, providers as docker, Volume } from "@alchemy.run/docker";
import { providers as neon, Project } from "@alchemy.run/neon";
import { Action, ALCHEMY_DEV, localState, Stack } from "alchemy";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Effect, Layer, Redacted, Schedule } from "effect";

const migrationsFolder = fileURLToPath(new URL("apps/server/drizzle", import.meta.url));

/** Applies the drizzle migrations; runs again when a migration is added. */
const Migrate = Action(
  "Migrate",
  // `database` and `migrations` are only there to run again on a new database or migration.
  Effect.fn(function* (input: {
    database: string;
    connectionUri: string;
    migrations: ReadonlyArray<string>;
  }) {
    yield* Effect.tryPromise(async () => {
      const db = drizzle(input.connectionUri);
      try {
        await migrate(db, { migrationsFolder });
      } finally {
        await db.$client.end();
      }
    }).pipe(
      // The local container accepts connections a few seconds after it starts.
      Effect.retry({ schedule: Schedule.spaced("1 second"), times: 30 }),
      Effect.orDie,
    );
  }),
);

/** PostgreSQL in Docker for `alchemy dev`, with the credentials of the seed and drizzle-kit defaults. */
const LocalDatabase = Effect.gen(function* () {
  const data = yield* Volume("PostgresData");
  const container = yield* Container("Postgres", {
    image: "postgres:17",
    environment: {
      POSTGRES_USER: "pizza",
      POSTGRES_PASSWORD: "pizza",
      POSTGRES_DB: "pizza_panic",
    },
    ports: [{ external: 5432, internal: 5432 }],
    volumes: [{ hostPath: data.name, containerPath: "/var/lib/postgresql/data" }],
    start: true,
  });
  const origin = {
    scheme: "postgres",
    host: "localhost",
    port: 5432,
    database: "pizza_panic",
    user: "pizza",
    password: Redacted.make("pizza"),
  } as const;
  return {
    id: container.id,
    connectionUri: "postgres://pizza:pizza@localhost:5432/pizza_panic",
    origin,
    // The container has no TLS.
    devOrigin: { ...origin, sslmode: "disable" } as const,
  };
});

/** Neon for the deployed app. */
const NeonDatabase = Effect.gen(function* () {
  const project = yield* Project("Database", { region: "aws-eu-central-1" });
  return {
    id: project.projectId,
    connectionUri: project.connectionUri,
    origin: project.origin,
    devOrigin: undefined,
  };
});

export default Stack(
  "PizzaPanic",
  {
    providers: Layer.mergeAll(cloudflare(), neon(), docker()),
    state: localState(),
  },
  Effect.gen(function* () {
    const database = (yield* ALCHEMY_DEV) ? yield* LocalDatabase : yield* NeonDatabase;

    yield* Migrate({
      database: database.id,
      connectionUri: database.connectionUri,
      migrations: readdirSync(migrationsFolder),
    });

    const hyperdrive = yield* Hyperdrive.Connection("Hyperdrive", {
      origin: database.origin,
      dev: database.devOrigin,
      // Every screen must see a status change at once.
      caching: { disabled: true },
    });

    const server = yield* Worker("Server", {
      main: fileURLToPath(new URL("apps/server/src/main.ts", import.meta.url)),
      env: {
        HYPERDRIVE: hyperdrive,
        PIZZA: DurableObject("PizzaRoom"),
      },
    });

    // A static site: `Website.Vite` cannot prerender React Router's SPA fallback.
    const web = yield* Website.StaticSite("Web", {
      cwd: fileURLToPath(new URL("apps/web", import.meta.url)),
      command: "vp exec react-router build",
      outdir: "build/client",
      env: { VITE_SERVER_URL: server.url.as<string>() },
      // The alchemy CLI runs with NODE_ENV=production, which breaks React's dev runtime.
      dev: { command: "env NODE_ENV=development vp exec react-router dev" },
      assets: { notFoundHandling: "single-page-application" },
    });

    return { server: server.url, web: web.url };
  }),
);
