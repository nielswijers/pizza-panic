import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { OrderNotFound, OVEN_COUNT, PizzaRpcs } from "@pizza-panic/shared";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { and, count, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { Effect, Layer, PubSub, Stream } from "effect";
import { HttpRouter, HttpMiddleware } from "effect/http";
import { couriers, orderItems, orders } from "./db/schema.ts";
import { RpcSerialization, RpcServer } from "effect/rpc";

const db = drizzle(
  process.env.DATABASE_URL ?? "postgres://pizza:pizza@localhost:5432/pizza_panic",
  { casing: "snake_case" },
);

await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });

/** Published after every order change; subscribers refetch what they show. */
const orderChanges = Effect.runSync(PubSub.unbounded<void>());
const notifyChange = PubSub.publish(orderChanges, undefined);

const toOrder = (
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

const findOrder = (id: string) =>
  Effect.gen(function* () {
    const [row] = yield* Effect.promise(() => db.select().from(orders).where(eq(orders.id, id)));
    if (!row) {
      return yield* new OrderNotFound();
    }
    const items = yield* Effect.promise(() =>
      db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    );
    return toOrder(row, items);
  });

/** The courier with the fewest orders on the way; the lowest id wins a tie. */
const leastBusyCourier = sql`(
  select c.id from couriers c
  order by (select count(*) from orders o where o.courier_id = c.id and o.status = 'on_the_way'), c.id
  limit 1
)`;

const PizzaHandlers = PizzaRpcs.toLayer({
  createOrder: (input) =>
    Effect.promise(() =>
      db.transaction(async (tx) => {
        const [order] = await tx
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
        await tx.insert(orderItems).values(items);
        return order.id;
      }),
    ).pipe(Effect.tap(() => notifyChange)),
  listOrders: ({ status, pageIndex, pageSize }) =>
    Effect.promise(async () => {
      const where = status ? eq(orders.status, status) : undefined;
      const [rows, [{ total }]] = await Promise.all([
        db
          .select()
          .from(orders)
          .where(where)
          .orderBy(desc(orders.createdAt), desc(orders.id))
          .limit(pageSize)
          .offset(pageIndex * pageSize),
        db.select({ total: count() }).from(orders).where(where),
      ]);
      const items = rows.length
        ? await db
            .select()
            .from(orderItems)
            .where(
              inArray(
                orderItems.orderId,
                rows.map((row) => row.id),
              ),
            )
        : [];
      return {
        total,
        orders: rows.map((row) => toOrder(row, items)),
      };
    }),
  listBakeQueue: () =>
    Effect.promise(async () => {
      const rows = await db
        .select()
        .from(orders)
        .where(inArray(orders.status, ["burned", "received"]))
        .orderBy(sql`${orders.status} = 'burned' desc`, orders.statusChangedAt, orders.id);
      const items = rows.length
        ? await db
            .select()
            .from(orderItems)
            .where(
              inArray(
                orderItems.orderId,
                rows.map((row) => row.id),
              ),
            )
        : [];
      return rows.map((row) => toOrder(row, items));
    }),
  listOvens: () =>
    Effect.promise(async () => {
      const rows = await db.select().from(orders).where(isNotNull(orders.oven));
      const items = rows.length
        ? await db
            .select()
            .from(orderItems)
            .where(
              inArray(
                orderItems.orderId,
                rows.map((row) => row.id),
              ),
            )
        : [];
      return Array.from({ length: OVEN_COUNT }, (_, index) => {
        const row = rows.find((candidate) => candidate.oven === index + 1);
        return row ? toOrder(row, items) : null;
      });
    }),
  bakeOrder: ({ id }) =>
    Effect.tryPromise(async () => {
      const taken = await db
        .select({ oven: orders.oven })
        .from(orders)
        .where(isNotNull(orders.oven));
      const oven = Array.from({ length: OVEN_COUNT }, (_, index) => index + 1).find(
        (number) => !taken.some((row) => row.oven === number),
      );
      if (oven === undefined) {
        return;
      }
      await db
        .update(orders)
        .set({ status: "in_oven", oven, statusChangedAt: sql`now()` })
        .where(and(eq(orders.id, id), inArray(orders.status, ["received", "burned"])));
    }).pipe(
      // The unique index rejects an oven that was taken in the meantime.
      Effect.ignore,
      Effect.andThen(notifyChange),
      Effect.asVoid,
    ),
  listCouriers: () =>
    Effect.promise(() =>
      db
        .select({ id: couriers.id, name: couriers.name, activeOrders: count(orders.id) })
        .from(couriers)
        .leftJoin(orders, and(eq(orders.courierId, couriers.id), eq(orders.status, "on_the_way")))
        .groupBy(couriers.id)
        .orderBy(couriers.id),
    ),
  listCourierOrders: ({ courierId }) =>
    Effect.promise(async () => {
      const rows = await db
        .select()
        .from(orders)
        .where(and(eq(orders.courierId, courierId), eq(orders.status, "on_the_way")))
        .orderBy(orders.statusChangedAt, orders.id);
      const items = rows.length
        ? await db
            .select()
            .from(orderItems)
            .where(
              inArray(
                orderItems.orderId,
                rows.map((row) => row.id),
              ),
            )
        : [];
      return rows.map((row) => toOrder(row, items));
    }),
  getOverview: () =>
    Effect.promise(async () => {
      const [countRows, rows] = await Promise.all([
        db.select({ status: orders.status, total: count() }).from(orders).groupBy(orders.status),
        db
          .select()
          .from(orders)
          .where(inArray(orders.status, ["received", "in_oven", "on_the_way"]))
          .orderBy(orders.statusChangedAt, orders.id),
      ]);
      const items = rows.length
        ? await db
            .select()
            .from(orderItems)
            .where(
              inArray(
                orderItems.orderId,
                rows.map((row) => row.id),
              ),
            )
        : [];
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
    }),
  getOrder: ({ id }) => findOrder(id),
  updateOrderStatus: ({ id, status }) =>
    Effect.gen(function* () {
      yield* Effect.promise(() =>
        db
          .update(orders)
          .set({
            status,
            oven: null,
            // Leaving the oven assigns a courier; a delivered order keeps its courier.
            courierId:
              status === "on_the_way"
                ? leastBusyCourier
                : status === "delivered"
                  ? undefined
                  : null,
            statusChangedAt: sql`now()`,
          })
          .where(and(eq(orders.id, id), ne(orders.status, status))),
      );
      yield* notifyChange;
      return yield* findOrder(id);
    }),
  orderChanges: () => Stream.fromPubSub(orderChanges),
});

const RpcRoute = RpcServer.layerHttp({ group: PizzaRpcs, path: "/rpc", protocol: "http" }).pipe(
  Layer.provide(PizzaHandlers),
  Layer.provide(RpcSerialization.layerNdjson),
);

const Server = HttpRouter.serve(RpcRoute, { middleware: HttpMiddleware.cors() }).pipe(
  Layer.provide(NodeHttpServer.layer(createServer, { port: Number(process.env.PORT ?? 3001) })),
);

NodeRuntime.runMain(Layer.launch(Server));
