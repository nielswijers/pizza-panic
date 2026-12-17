import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { ORDER_STATUSES } from "@pizza-panic/shared";
import { AsyncResult } from "effect/reactivity";
import { ArrowLeftIcon } from "lucide-react";
import { Link } from "react-router";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { StuckSignal } from "~/components/stuck-signal";
import { PizzaClient, STATUS_LABELS } from "~/lib/pizza-client";
import type { Route } from "./+types/order-detail";

const STATUS_ITEMS = ORDER_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

export function meta() {
  return [{ title: "Bestelling · Pizza Panic" }];
}

export default function OrderDetail({ params }: Route.ComponentProps) {
  const result = useAtomValue(
    PizzaClient.query("getOrder", { id: params.orderId }, { reactivityKeys: ["orders"] }),
  );
  const updateStatus = useAtomSet(PizzaClient.mutation("updateOrderStatus"));
  const order = AsyncResult.isSuccess(result) ? result.value : undefined;

  return (
    <div className="flex max-w-lg flex-col gap-4">
      <Link
        to="/orders"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeftIcon className="size-4" /> Bestellingen
      </Link>
      {order ? (
        <>
          <h1 className="text-xl font-semibold">Bestelling van {order.customerName}</h1>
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
                    <SelectItem
                      key={item.value}
                      value={item.value}
                      disabled={item.value === "in_oven"}
                    >
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </dd>
          </dl>
        </>
      ) : (
        <p>{AsyncResult.isFailure(result) ? "Bestelling niet gevonden." : "Laden…"}</p>
      )}
    </div>
  );
}
