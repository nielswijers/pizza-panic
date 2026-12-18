import { PizzaRpcs } from "@pizza-panic/shared";
import { Effect, Layer, Stream } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient as EffectRpcClient, RpcSerialization } from "effect/rpc";
import { AtomRpc, Reactivity } from "effect/reactivity";

export class RpcClient extends AtomRpc.Service<RpcClient>()("RpcClient", {
  group: PizzaRpcs,
  protocol: EffectRpcClient.layerProtocolHttp({
    url: `${import.meta.env.VITE_SERVER_URL}/rpc`,
  }).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson])),
}) {}

/** Mount once: refreshes every query with the "orders" key when the server signals a change. */
export const orderChangesAtom = RpcClient.runtime.atom(
  Effect.gen(function* () {
    const client = yield* RpcClient;
    yield* client("orderChanges", undefined).pipe(
      Stream.runForEach(() => Reactivity.invalidate(["orders"])),
    );
  }),
);
