import { PgClient } from "@effect/sql-pg";
import { makeWithDefaults } from "drizzle-orm/effect-postgres";
import { Context, Layer, Redacted } from "effect";

/** The drizzle database. Migrations run on deploy, see `alchemy.run.ts`. */
export class Database extends Context.Service<Database>()("Database", {
  make: makeWithDefaults(),
}) {
  static readonly layer = (url: string) =>
    Layer.effect(this, this.make).pipe(Layer.provide(PgClient.layer({ url: Redacted.make(url) })));
}
