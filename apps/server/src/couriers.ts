import { and, count, eq, sql } from "drizzle-orm";
import { Effect } from "effect";
import { Database } from "./db.ts";
import { couriers, orders } from "./db/schema.ts";
import { itemsOf, toOrder } from "./orders.ts";

/** The courier with the fewest orders on the way; the lowest id wins a tie. */
export const leastBusyCourier = sql`(
  select c.id from couriers c
  order by (select count(*) from orders o where o.courier_id = c.id and o.status = 'on_the_way'), c.id
  limit 1
)`;

export const listCouriers = Effect.fn("listCouriers")(function* () {
  const db = yield* Database;
  return yield* db
    .select({ id: couriers.id, name: couriers.name, activeOrders: count(orders.id) })
    .from(couriers)
    .leftJoin(orders, and(eq(orders.courierId, couriers.id), eq(orders.status, "on_the_way")))
    .groupBy(couriers.id)
    .orderBy(couriers.id);
}, Effect.orDie);

export const listCourierOrders = Effect.fn("listCourierOrders")(function* (courierId: number) {
  const db = yield* Database;
  const rows = yield* db
    .select()
    .from(orders)
    .where(and(eq(orders.courierId, courierId), eq(orders.status, "on_the_way")))
    .orderBy(orders.statusChangedAt, orders.id);
  const items = yield* itemsOf(rows);
  return rows.map((row) => toOrder(row, items));
}, Effect.orDie);
