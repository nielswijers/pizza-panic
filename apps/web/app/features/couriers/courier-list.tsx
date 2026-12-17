import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { Link } from "react-router";
import { couriersAtom } from "./atoms";

export function CourierList() {
  const result = useAtomValue(couriersAtom);
  const couriers = AsyncResult.isSuccess(result) ? result.value : undefined;

  return (
    <>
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
    </>
  );
}
