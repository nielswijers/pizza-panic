import type { CreateOrderInput, OrderStatus } from "@pizza-panic/shared";
import { OrderNotFound } from "@pizza-panic/shared";
import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { Effect } from "effect";
import { notifyChange } from "./changes.ts";
import { leastBusyCourier } from "./couriers.ts";
import { Database } from "./db.ts";
import { orderItems, orders } from "./db/schema.ts";

export const toOrder = (
  row: typeof orders.$inferSelect,
  items: ReadonlyArray<typeof orderItems.$inferSelect>,
) => ({
  id: row.id,
  customerName: row.customerName,
  phone: row.phone,
  street: row.street,
  postalCode: row.postalCode,
  city: row.city,
  status: row.status,
  statusChangedAt: row.statusChangedAt.toISOString(),
  pizzas: items.flatMap((item) =>
    item.orderId === row.id ? [{ pizza: item.pizza, quantity: item.quantity }] : [],
  ),
});

/** The pizzas of the given orders, for `toOrder`. */
export const itemsOf = Effect.fn("itemsOf")(function* (
  rows: ReadonlyArray<typeof orders.$inferSelect>,
) {
  if (!rows.length) {
    return [];
  }
  const db = yield* Database;
  return yield* db
    .select()
    .from(orderItems)
    .where(
      inArray(
        orderItems.orderId,
        rows.map((row) => row.id),
      ),
    );
});

export const createOrder = Effect.fn("createOrder")(function* (
  input: typeof CreateOrderInput.Type,
) {
  const db = yield* Database;
  const id = yield* db.transaction((tx) =>
    Effect.gen(function* () {
      const [order] = yield* tx
        .insert(orders)
        .values({
          customerName: input.name,
          phone: input.phone,
          street: input.street,
          postalCode: input.postalCode,
          city: input.city,
        })
        .returning({ id: orders.id });
      const items = Object.entries(input.pizzas)
        .filter(([, quantity]) => quantity > 0)
        .map(([pizza, quantity]) => ({ orderId: order.id, pizza, quantity }));
      yield* tx.insert(orderItems).values(items);
      return order.id;
    }),
  );
  yield* notifyChange;
  return id;
}, Effect.orDie);

export const listOrders = Effect.fn("listOrders")(function* ({
  status,
  pageIndex,
  pageSize,
}: {
  readonly status?: typeof OrderStatus.Type | undefined;
  readonly pageIndex: number;
  readonly pageSize: number;
}) {
  const db = yield* Database;
  const where = status ? eq(orders.status, status) : undefined;
  const [rows, [{ total }]] = yield* Effect.all([
    db
      .select()
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(pageSize)
      .offset(pageIndex * pageSize),
    db.select({ total: count() }).from(orders).where(where),
  ]);
  const items = yield* itemsOf(rows);
  return { total, orders: rows.map((row) => toOrder(row, items)) };
}, Effect.orDie);

export const findOrder = Effect.fn("findOrder")(function* (id: string) {
  const db = yield* Database;
  const [row] = yield* Effect.orDie(db.select().from(orders).where(eq(orders.id, id)));
  if (!row) {
    return yield* new OrderNotFound();
  }
  const items = yield* Effect.orDie(db.select().from(orderItems).where(eq(orderItems.orderId, id)));
  return toOrder(row, items);
});

export const updateOrderStatus = Effect.fn("updateOrderStatus")(function* (
  id: string,
  status: typeof OrderStatus.Type,
) {
  const db = yield* Database;
  yield* Effect.orDie(
    db
      .update(orders)
      .set({
        status,
        oven: null,
        // Leaving the oven assigns a courier; a delivered order keeps its courier.
        courierId:
          status === "on_the_way" ? leastBusyCourier : status === "delivered" ? undefined : null,
        statusChangedAt: sql`now()`,
      })
      .where(and(eq(orders.id, id), ne(orders.status, status))),
  );
  yield* notifyChange;
  return yield* findOrder(id);
});
