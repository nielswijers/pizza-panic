import { PizzaRpcs } from "@pizza-panic/shared";
import type { OrderStatus } from "@pizza-panic/shared";
import { Effect, Layer, Stream } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { AtomRpc, Reactivity } from "effect/reactivity";

export class PizzaClient extends AtomRpc.Service<PizzaClient>()("PizzaClient", {
  group: PizzaRpcs,
  protocol: RpcClient.layerProtocolHttp({ url: "http://localhost:3001/rpc" }).pipe(
    Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]),
  ),
}) {}

export const STATUS_LABELS: Record<typeof OrderStatus.Type, string> = {
  received: "Ontvangen",
  in_oven: "In de oven",
  on_the_way: "Onderweg",
  delivered: "Bezorgd",
  burned: "Verbrand",
};

/** Mount once: refreshes every query with the "orders" key when the server signals a change. */
export const orderChangesAtom = PizzaClient.runtime.atom(
  Effect.gen(function* () {
    const client = yield* PizzaClient;
    yield* client("orderChanges", undefined).pipe(
      Stream.runForEach(() => Reactivity.invalidate(["orders"])),
    );
  }),
);
