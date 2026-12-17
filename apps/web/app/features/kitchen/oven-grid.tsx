import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { OVEN_COUNT } from "@pizza-panic/shared";
import { AsyncResult } from "effect/reactivity";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { formatPizzas } from "~/features/orders/format";
import { StuckSignal } from "~/features/orders/stuck-signal";
import { RpcClient } from "~/lib/rpc-client";
import { ovensAtom } from "./atoms";

const LOADING_OVENS = Array.from({ length: OVEN_COUNT }, () => null);

export function OvenGrid() {
  const result = useAtomValue(ovensAtom);
  const ovens = AsyncResult.isSuccess(result) ? result.value : undefined;
  const updateStatus = useAtomSet(RpcClient.mutation("updateOrderStatus"));

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {(ovens ?? LOADING_OVENS).map((order, index) => (
        <div key={index} className="flex min-h-32 flex-col gap-2 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Oven {index + 1}</h2>
            {order && <StuckSignal status={order.status} statusChangedAt={order.statusChangedAt} />}
          </div>
          {order ? (
            <>
              <div className="text-sm">
                <Link to={`/orders/${order.id}`} className="font-medium hover:underline">
                  {order.customerName}
                </Link>
                <div className="text-muted-foreground">{formatPizzas(order.pizzas)}</div>
              </div>
              <div className="mt-auto flex gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    updateStatus({
                      payload: { id: order.id, status: "on_the_way" },
                      reactivityKeys: ["orders"],
                    })
                  }
                >
                  Klaar
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() =>
                    updateStatus({
                      payload: { id: order.id, status: "burned" },
                      reactivityKeys: ["orders"],
                    })
                  }
                >
                  Verbrand
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{ovens ? "Vrij" : "Laden…"}</p>
          )}
        </div>
      ))}
    </div>
  );
}
