import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { ORDER_STATUSES } from "@pizza-panic/shared";
import { AsyncResult } from "effect/reactivity";
import { PageTitle } from "~/components/page";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { RpcClient } from "~/lib/rpc-client";
import { STATUS_LABELS } from "./format";
import { StuckSignal } from "./stuck-signal";

const STATUS_ITEMS = ORDER_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

export function OrderDetails({ orderId }: { orderId: string }) {
  const result = useAtomValue(
    RpcClient.query("getOrder", { id: orderId }, { reactivityKeys: ["orders"] }),
  );
  const updateStatus = useAtomSet(RpcClient.mutation("updateOrderStatus"));
  const order = AsyncResult.isSuccess(result) ? result.value : undefined;

  if (!order) {
    return <p>{AsyncResult.isFailure(result) ? "Bestelling niet gevonden." : "Laden…"}</p>;
  }

  return (
    <>
      <PageTitle>Bestelling van {order.customerName}</PageTitle>
      <dl className="group grid grid-cols-[8rem_1fr] gap-2 text-sm">
        <dt className="text-muted-foreground">Telefoonnummer</dt>
        <dd>{order.phone}</dd>
        <dt className="text-muted-foreground">Adres</dt>
        <dd>
          {order.street}, {order.postalCode} {order.city}
        </dd>
        <dt className="text-muted-foreground">Pizza&apos;s</dt>
        <dd>
          {order.pizzas.map(({ pizza, quantity }) => (
            <div key={pizza}>
              {quantity}× {pizza}
            </div>
          ))}
        </dd>
        <dt className="text-muted-foreground">Status sinds</dt>
        <dd>
          {new Date(order.statusChangedAt).toLocaleString("nl-NL", {
            dateStyle: "short",
            timeStyle: "short",
          })}{" "}
          <StuckSignal status={order.status} statusChangedAt={order.statusChangedAt} />
        </dd>
        <dt className="text-muted-foreground">Status</dt>
        <dd>
          <Select
            items={STATUS_ITEMS}
            value={order.status}
            onValueChange={(status) =>
              status &&
              updateStatus({
                payload: { id: order.id, status },
                reactivityKeys: ["orders"],
              })
            }
          >
            <SelectTrigger className="w-48" aria-label="Status wijzigen">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_ITEMS.map((item) => (
                // An oven has to be chosen on the kitchen page.
                <SelectItem key={item.value} value={item.value} disabled={item.value === "in_oven"}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </dd>
      </dl>
    </>
  );
}
