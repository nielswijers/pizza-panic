import { PizzaRpcs } from "@pizza-panic/shared";
import { Layer } from "effect";
import { HttpRouter } from "effect/http";
import { RpcSerialization, RpcServer } from "effect/rpc";
import { OrderChanges, orderChanges } from "./changes.ts";
import { listCourierOrders, listCouriers } from "./couriers.ts";
import { Database } from "./db.ts";
import { bakeOrder, listBakeQueue, listOvens } from "./kitchen.ts";
import { createOrder, findOrder, listOrders, updateOrderStatus } from "./orders.ts";
import { getOverview } from "./overview.ts";

/** The bindings declared on the Worker in `alchemy.run.ts`. */
interface Env {
  readonly HYPERDRIVE: { readonly connectionString: string };
  readonly PIZZA: {
    getByName(name: string): { fetch(request: Request): Promise<Response> };
  };
}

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
});

const RpcRoute = RpcServer.layerHttp({ group: PizzaRpcs, path: "/rpc", protocol: "http" }).pipe(
  Layer.provide(PizzaHandlers),
  Layer.provide(RpcSerialization.layerNdjson),
);

/**
 * Serves every RPC from one instance, so the in-memory `OrderChanges` PubSub
 * reaches every open screen.
 */
export class PizzaRoom {
  readonly #web: ReturnType<typeof makeWebHandler>;

  constructor(_state: unknown, env: Env) {
    this.#web = makeWebHandler(env.HYPERDRIVE.connectionString);
  }

  fetch(request: Request) {
    return this.#web.handler(request);
  }
}

const makeWebHandler = (databaseUrl: string) =>
  HttpRouter.toWebHandler(
    Layer.mergeAll(RpcRoute, HttpRouter.cors()).pipe(
      Layer.provide([Database.layer(databaseUrl), OrderChanges.layer]),
    ),
  );

export default {
  fetch: (request: Request, env: Env) => env.PIZZA.getByName("pizza").fetch(request),
};
