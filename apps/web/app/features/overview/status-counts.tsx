import { useAtomValue } from "@effect/atom-react";
import { ORDER_STATUSES } from "@pizza-panic/shared";
import { AsyncResult } from "effect/reactivity";
import { STATUS_LABELS } from "~/features/orders/format";
import { overviewAtom } from "./atoms";

export function StatusCounts() {
  const result = useAtomValue(overviewAtom);
  const overview = AsyncResult.isSuccess(result) ? result.value : undefined;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-medium">Bestellingen per status</h2>
      {AsyncResult.isFailure(result) && <p>Aantallen laden mislukt.</p>}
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
  );
}
