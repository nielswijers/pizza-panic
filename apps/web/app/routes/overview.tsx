import { useAtomValue } from "@effect/atom-react";
import { getStuckSignal, ORDER_STATUSES } from "@pizza-panic/shared";
import { useEffect, useState } from "react";
import { AsyncResult } from "effect/reactivity";
import { Link } from "react-router";
import { StuckSignal } from "~/components/stuck-signal";
import { PizzaClient, STATUS_LABELS } from "~/lib/pizza-client";

const overviewAtom = PizzaClient.query("getOverview", undefined, { reactivityKeys: ["orders"] });
const ovensAtom = PizzaClient.query("listOvens", undefined, { reactivityKeys: ["orders"] });
const couriersAtom = PizzaClient.query("listCouriers", undefined, { reactivityKeys: ["orders"] });

export function meta() {
  return [{ title: "Overzicht · Pizza Panic" }];
}

export default function Overview() {
  const overviewResult = useAtomValue(overviewAtom);
  const ovensResult = useAtomValue(ovensAtom);
  const couriersResult = useAtomValue(couriersAtom);
  const overview = AsyncResult.isSuccess(overviewResult) ? overviewResult.value : undefined;
  const ovens = AsyncResult.isSuccess(ovensResult) ? ovensResult.value : undefined;
  const couriers = AsyncResult.isSuccess(couriersResult) ? couriersResult.value : undefined;

  // Orders become stuck by time passing, without a status change, so re-evaluate every second.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const stuckOrders = (overview?.openOrders ?? []).filter(
    (order) => getStuckSignal(order.status, order.statusChangedAt, now)?.level === "stuck",
  );

  const busyOvens = ovens?.filter(Boolean).length;
  const busyCouriers = couriers?.filter((courier) => courier.activeOrders > 0).length;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Overzicht</h1>
      {(AsyncResult.isFailure(overviewResult) ||
        AsyncResult.isFailure(ovensResult) ||
        AsyncResult.isFailure(couriersResult)) && <p>Overzicht laden mislukt.</p>}

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Bestellingen per status</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {ORDER_STATUSES.map((status) => (
            <div key={status} className="flex flex-col gap-1 rounded-lg border p-4">
              <span className="text-sm text-muted-foreground">{STATUS_LABELS[status]}</span>
              <span className="text-2xl font-semibold tabular-nums">
                {overview ? overview.counts[status] : "…"}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1 rounded-lg border p-4">
          <h2 className="font-medium">Ovens</h2>
          <span className="text-2xl font-semibold tabular-nums">
            {busyOvens === undefined ? "…" : `${busyOvens} van ${ovens?.length} bezet`}
          </span>
        </div>
        <div className="flex flex-col gap-1 rounded-lg border p-4">
          <h2 className="font-medium">Bezorgers</h2>
          <span className="text-2xl font-semibold tabular-nums">
            {busyCouriers === undefined ? "…" : `${busyCouriers} van ${couriers?.length} onderweg`}
          </span>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Vastgelopen bestellingen</h2>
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
    </div>
  );
}
