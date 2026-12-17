import { createServer } from "node:http";
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { PizzaRpcs } from "@pizza-panic/shared";
import { Layer } from "effect";
import { HttpMiddleware, HttpRouter } from "effect/http";
import { RpcSerialization, RpcServer } from "effect/rpc";
import { OrderChanges, orderChanges } from "./changes.ts";
import { listCourierOrders, listCouriers } from "./couriers.ts";
import { Database } from "./db.ts";
import { bakeOrder, listBakeQueue, listOvens } from "./kitchen.ts";
import { createOrder, findOrder, listOrders, updateOrderStatus } from "./orders.ts";
import { getOverview } from "./overview.ts";

const PizzaHandlers = PizzaRpcs.toLayer({
  createOrder: (input) => createOrder(input),
  listOrders: (input) => listOrders(input),
  orderChanges: () => orderChanges(),
  getOrder: ({ id }) => findOrder(id),
  updateOrderStatus: ({ id, status }) => updateOrderStatus(id, status),
  listBakeQueue: () => listBakeQueue(),
  listOvens: () => listOvens(),
  bakeOrder: ({ id }) => bakeOrder(id),
  listCouriers: () => listCouriers(),
  listCourierOrders: ({ courierId }) => listCourierOrders(courierId),
  getOverview: () => getOverview(),
}).pipe(Layer.provide([Database.layer, OrderChanges.layer]));

const RpcRoute = RpcServer.layerHttp({ group: PizzaRpcs, path: "/rpc", protocol: "http" }).pipe(
  Layer.provide(PizzaHandlers),
  Layer.provide(RpcSerialization.layerNdjson),
);

const Server = HttpRouter.serve(RpcRoute, { middleware: HttpMiddleware.cors() }).pipe(
  Layer.provide(NodeHttpServer.layer(createServer, { port: Number(process.env.PORT ?? 3001) })),
);

NodeRuntime.runMain(Layer.launch(Server));
