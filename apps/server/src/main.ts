import { createServer } from "node:http";
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { PizzaRpcs } from "@pizza-panic/shared";
import { drizzle } from "drizzle-orm/node-postgres";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpMiddleware } from "effect/http";
import { orderItems, orders } from "./db/schema.ts";
import { RpcSerialization, RpcServer } from "effect/rpc";

const db = drizzle(
  process.env.DATABASE_URL ?? "postgres://pizza:pizza@localhost:5432/pizza_panic",
  { casing: "snake_case" },
);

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
});

const RpcRoute = RpcServer.layerHttp({ group: PizzaRpcs, path: "/rpc", protocol: "http" }).pipe(
  Layer.provide(PizzaHandlers),
  Layer.provide(RpcSerialization.layerJson),
);

const Server = HttpRouter.serve(RpcRoute, { middleware: HttpMiddleware.cors() }).pipe(
  Layer.provide(NodeHttpServer.layer(createServer, { port: Number(process.env.PORT ?? 3001) })),
);

NodeRuntime.runMain(Layer.launch(Server));
