import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { PizzaRpcs } from "@pizza-panic/shared";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { count, desc, eq, inArray } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpMiddleware } from "effect/http";
import { orderItems, orders } from "./db/schema.ts";
import { RpcSerialization, RpcServer } from "effect/rpc";

const db = drizzle(
  process.env.DATABASE_URL ?? "postgres://pizza:pizza@localhost:5432/pizza_panic",
  { casing: "snake_case" },
);

await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });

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
    ),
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
        orders: rows.map((row) => ({
          id: row.id,
          customerName: row.customerName,
          street: row.street,
          postalCode: row.postalCode,
          city: row.city,
          status: row.status,
          statusChangedAt: row.statusChangedAt.toISOString(),
          pizzas: items
            .filter((item) => item.orderId === row.id)
            .map(({ pizza, quantity }) => ({ pizza, quantity })),
        })),
      };
    }),
});

const RpcRoute = RpcServer.layerHttp({ group: PizzaRpcs, path: "/rpc", protocol: "http" }).pipe(
  Layer.provide(PizzaHandlers),
  Layer.provide(RpcSerialization.layerJson),
);

const Server = HttpRouter.serve(RpcRoute, { middleware: HttpMiddleware.cors() }).pipe(
  Layer.provide(NodeHttpServer.layer(createServer, { port: Number(process.env.PORT ?? 3001) })),
);

NodeRuntime.runMain(Layer.launch(Server));
