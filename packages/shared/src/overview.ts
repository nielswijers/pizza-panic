import { Schema } from "effect";
import type { ORDER_STATUSES } from "./orders.ts";
import { OrderStatus, OrderSummary } from "./orders.ts";

export const Overview = Schema.Struct({
  counts: Schema.Record(OrderStatus, Schema.Number),
  /** Orders in a status that has a maximum duration, for the stuck signal. */
  openOrders: Schema.Array(OrderSummary),
});

const MINUTE = 60_000;
const STUCK_AFTER_MS: Partial<Record<(typeof ORDER_STATUSES)[number], number>> = {
  received: 10 * MINUTE,
  in_oven: 15 * MINUTE,
  on_the_way: 30 * MINUTE,
};
const WARNING_RATIO = 0.8;

/** "warning" from 80% of the maximum duration in a status, "stuck" from 100%. `remainingMs` counts down to the maximum. Statuses without a maximum have no signal. */
export const getStuckSignal = (
  status: typeof OrderStatus.Type,
  statusChangedAt: string,
  now: number,
): { level: "ok" | "warning" | "stuck"; remainingMs: number } | undefined => {
  const limit = STUCK_AFTER_MS[status];
  if (limit === undefined) {
    return undefined;
  }
  const elapsed = now - new Date(statusChangedAt).getTime();
  const remainingMs = limit - elapsed;
  if (remainingMs <= 0) {
    return { level: "stuck", remainingMs };
  }
  return { level: elapsed >= limit * WARNING_RATIO ? "warning" : "ok", remainingMs };
};
