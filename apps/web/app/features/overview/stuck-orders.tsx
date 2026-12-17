import { useAtomValue } from "@effect/atom-react";
import { getStuckSignal } from "@pizza-panic/shared";
import { AsyncResult } from "effect/reactivity";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { STATUS_LABELS } from "~/features/orders/format";
import { StuckSignal } from "~/features/orders/stuck-signal";
import { overviewAtom } from "./atoms";

export function StuckOrders() {
  const result = useAtomValue(overviewAtom);
  const overview = AsyncResult.isSuccess(result) ? result.value : undefined;

  // Orders become stuck by time passing, without a status change, so re-evaluate every second.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const stuckOrders = (overview?.openOrders ?? []).filter(
    (order) => getStuckSignal(order.status, order.statusChangedAt, now)?.level === "stuck",
  );

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-medium">Vastgelopen bestellingen</h2>
      {AsyncResult.isFailure(result) && <p>Vastgelopen bestellingen laden mislukt.</p>}
      {overview && stuckOrders.length === 0 && (
        <p className="text-sm text-muted-foreground">Geen vastgelopen bestellingen.</p>
      )}
      <ul className="flex flex-col gap-2">
        {stuckOrders.map((order) => (
          <li key={order.id} className="group flex items-center gap-3 rounded-lg border p-3">
            <StuckSignal status={order.status} statusChangedAt={order.statusChangedAt} />
            <Link to={`/orders/${order.id}`} className="font-medium hover:underline">
              {order.customerName}
            </Link>
            <span className="text-sm text-muted-foreground">
              {STATUS_LABELS[order.status]} sinds{" "}
              {new Date(order.statusChangedAt).toLocaleTimeString("nl-NL", {
                timeStyle: "short",
              })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
