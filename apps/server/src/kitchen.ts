import { OVEN_COUNT } from "@pizza-panic/shared";
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { Effect } from "effect";
import { notifyChange } from "./changes.ts";
import { Database } from "./db.ts";
import { orders } from "./db/schema.ts";
import { itemsOf, toOrder } from "./orders.ts";

/** Burned orders first, then received orders, oldest first. */
export const listBakeQueue = Effect.fn("listBakeQueue")(function* () {
  const db = yield* Database;
  const rows = yield* db
    .select()
    .from(orders)
    .where(inArray(orders.status, ["burned", "received"]))
    .orderBy(sql`${orders.status} = 'burned' desc`, orders.statusChangedAt, orders.id);
  const items = yield* itemsOf(rows);
  return rows.map((row) => toOrder(row, items));
}, Effect.orDie);

/** One entry per oven: the order in it, or null when it is free. */
export const listOvens = Effect.fn("listOvens")(function* () {
  const db = yield* Database;
  const rows = yield* db.select().from(orders).where(isNotNull(orders.oven));
  const items = yield* itemsOf(rows);
  return Array.from({ length: OVEN_COUNT }, (_, index) => {
    const row = rows.find((candidate) => candidate.oven === index + 1);
    return row ? toOrder(row, items) : null;
  });
}, Effect.orDie);

/** Puts the order in the first free oven; does nothing when all ovens are taken. */
export const bakeOrder = Effect.fn("bakeOrder")(
  function* (id: string) {
    const db = yield* Database;
    const taken = yield* db
      .select({ oven: orders.oven })
      .from(orders)
      .where(isNotNull(orders.oven));
    const oven = Array.from({ length: OVEN_COUNT }, (_, index) => index + 1).find(
      (number) => !taken.some((row) => row.oven === number),
    );
    if (oven === undefined) {
      return;
    }
    yield* db
      .update(orders)
      .set({ status: "in_oven", oven, statusChangedAt: sql`now()` })
      .where(and(eq(orders.id, id), inArray(orders.status, ["received", "burned"])));
  },
  // The unique index rejects an oven that was taken in the meantime.
  (effect) => Effect.ignore(effect),
  Effect.andThen(notifyChange),
);
