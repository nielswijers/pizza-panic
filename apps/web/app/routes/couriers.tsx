import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { Link } from "react-router";
import { PizzaClient } from "~/lib/pizza-client";

export const couriersAtom = PizzaClient.query("listCouriers", undefined, {
  reactivityKeys: ["orders"],
});

export function meta() {
  return [{ title: "Bezorgers · Pizza Panic" }];
}

export default function Couriers() {
  const result = useAtomValue(couriersAtom);
  const couriers = AsyncResult.isSuccess(result) ? result.value : undefined;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Bezorgers</h1>
      <p className="text-sm text-muted-foreground">
        Kies een bezorger om de bestellingen van die bezorger te zien.
      </p>
      {AsyncResult.isFailure(result) && <p>Bezorgers laden mislukt.</p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(couriers ?? []).map((courier) => (
          <Link
            key={courier.id}
            to={`/couriers/${courier.id}`}
            className="flex flex-col gap-1 rounded-lg border p-4 hover:bg-muted"
          >
            <span className="font-medium">{courier.name}</span>
            <span className="text-sm text-muted-foreground">
              {courier.activeOrders > 0
                ? `Onderweg · ${courier.activeOrders} ${courier.activeOrders === 1 ? "bestelling" : "bestellingen"}`
                : "Beschikbaar"}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
