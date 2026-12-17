import { fileURLToPath } from "node:url";
import { PgClient } from "@effect/sql-pg";
import { makeWithDefaults } from "drizzle-orm/effect-postgres";
import { migrate } from "drizzle-orm/effect-postgres/migrator";
import { Context, Effect, Layer, Redacted } from "effect";

/** The drizzle database, migrated before first use. */
export class Database extends Context.Service<Database>()("Database", {
  make: Effect.gen(function* () {
    const db = yield* makeWithDefaults();
    yield* Effect.orDie(
      migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) }),
    );
    return db;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(
    Layer.provide(
      PgClient.layer({
        url: Redacted.make(
          process.env.DATABASE_URL ?? "postgres://pizza:pizza@localhost:5432/pizza_panic",
        ),
      }),
    ),
  );
}
