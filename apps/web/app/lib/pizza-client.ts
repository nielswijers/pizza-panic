import { PizzaRpcs } from "@pizza-panic/shared";
import type { OrderStatus } from "@pizza-panic/shared";
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { AtomRpc } from "effect/reactivity";

export class PizzaClient extends AtomRpc.Service<PizzaClient>()("PizzaClient", {
  group: PizzaRpcs,
  protocol: RpcClient.layerProtocolHttp({ url: "http://localhost:3001/rpc" }).pipe(
    Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]),
  ),
}) {}

export const STATUS_LABELS: Record<typeof OrderStatus.Type, string> = {
  received: "Ontvangen",
  in_oven: "In de oven",
  on_the_way: "Onderweg",
  delivered: "Bezorgd",
  burned: "Verbrand",
};
