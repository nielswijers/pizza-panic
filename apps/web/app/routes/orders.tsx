import { useAtomValue } from "@effect/atom-react";
import { PizzaRpcs } from "@pizza-panic/shared";
import { AsyncResult, AtomRpc } from "effect/reactivity";
import { FetchHttpClient } from "effect/http";
import { Layer } from "effect";
import { RpcClient, RpcSerialization } from "effect/rpc";

class PizzaClient extends AtomRpc.Service<PizzaClient>()("PizzaClient", {
  group: PizzaRpcs,
  protocol: RpcClient.layerProtocolHttp({ url: "http://localhost:3001/rpc" }).pipe(
    Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]),
  ),
}) {}

const pingAtom = PizzaClient.query("ping", undefined);

export function meta() {
  return [{ title: "Bestellingen · Pizza Panic" }];
}

export default function Orders() {
  const ping = useAtomValue(pingAtom);

  return (
    <div>
      <h1 className="text-xl font-semibold">Bestellingen</h1>
      <p>
        Server:{" "}
        {AsyncResult.match(ping, {
          onInitial: () => "laden…",
          onFailure: () => "niet bereikbaar",
          onSuccess: (success) => success.value,
        })}
      </p>
    </div>
  );
}
