import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { couriersAtom } from "~/features/couriers/atoms";
import { ovensAtom } from "~/features/kitchen/atoms";

export function Occupancy() {
  const ovensResult = useAtomValue(ovensAtom);
  const couriersResult = useAtomValue(couriersAtom);
  const ovens = AsyncResult.isSuccess(ovensResult) ? ovensResult.value : undefined;
  const couriers = AsyncResult.isSuccess(couriersResult) ? couriersResult.value : undefined;
  const busyOvens = ovens?.filter(Boolean).length;
  const busyCouriers = couriers?.filter((courier) => courier.activeOrders > 0).length;

  return (
    <section className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1 rounded-lg border p-4">
        <h2 className="font-medium">Ovens</h2>
        <span className="text-2xl font-semibold tabular-nums">
          {AsyncResult.isFailure(ovensResult)
            ? "Laden mislukt"
            : busyOvens === undefined
              ? "…"
              : `${busyOvens} van ${ovens?.length} bezet`}
        </span>
      </div>
      <div className="flex flex-col gap-1 rounded-lg border p-4">
        <h2 className="font-medium">Bezorgers</h2>
        <span className="text-2xl font-semibold tabular-nums">
          {AsyncResult.isFailure(couriersResult)
            ? "Laden mislukt"
            : busyCouriers === undefined
              ? "…"
              : `${busyCouriers} van ${couriers?.length} onderweg`}
        </span>
      </div>
    </section>
  );
}
