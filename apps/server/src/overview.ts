import { count, inArray } from "drizzle-orm";
import { Effect } from "effect";
import { Database } from "./db.ts";
import { orders } from "./db/schema.ts";
import { itemsOf, toOrder } from "./orders.ts";

export const getOverview = Effect.fn("getOverview")(function* () {
  const db = yield* Database;
  const [countRows, rows] = yield* Effect.all([
    db.select({ status: orders.status, total: count() }).from(orders).groupBy(orders.status),
    db
      .select()
      .from(orders)
      .where(inArray(orders.status, ["received", "in_oven", "on_the_way"]))
      .orderBy(orders.statusChangedAt, orders.id),
  ]);
  const items = yield* itemsOf(rows);
  return {
    counts: {
      received: 0,
      in_oven: 0,
      on_the_way: 0,
      delivered: 0,
      burned: 0,
      ...Object.fromEntries(countRows.map(({ status, total }) => [status, total])),
    },
    openOrders: rows.map((row) => toOrder(row, items)),
  };
}, Effect.orDie);
