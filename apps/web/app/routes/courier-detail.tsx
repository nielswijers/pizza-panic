import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { ArrowLeftIcon } from "lucide-react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { StuckSignal } from "~/components/stuck-signal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { PizzaClient } from "~/lib/pizza-client";
import { couriersAtom } from "./couriers";
import type { Route } from "./+types/courier-detail";

export function meta() {
  return [{ title: "Bezorger · Pizza Panic" }];
}

export default function CourierDetail({ params }: Route.ComponentProps) {
  const courierId = Number(params.courierId);
  const result = useAtomValue(
    PizzaClient.query("listCourierOrders", { courierId }, { reactivityKeys: ["orders"] }),
  );
  const couriersResult = useAtomValue(couriersAtom);
  const courier = AsyncResult.isSuccess(couriersResult)
    ? couriersResult.value.find(({ id }) => id === courierId)
    : undefined;
  const orders = AsyncResult.isSuccess(result) ? result.value : undefined;
  const updateStatus = useAtomSet(PizzaClient.mutation("updateOrderStatus"));

  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/couriers"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeftIcon className="size-4" /> Bezorgers
      </Link>
      <h1 className="text-xl font-semibold">{courier?.name ?? "Bezorger"}</h1>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead />
              <TableHead>Klant</TableHead>
              <TableHead>Adres</TableHead>
              <TableHead>Pizza&apos;s</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders?.length ? (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <StuckSignal status={order.status} statusChangedAt={order.statusChangedAt} />
                  </TableCell>
                  <TableCell className="font-medium">{order.customerName}</TableCell>
                  <TableCell>
                    {order.street}, {order.postalCode} {order.city}
                  </TableCell>
                  <TableCell>
                    {order.pizzas.map(({ pizza, quantity }) => `${quantity}× ${pizza}`).join(", ")}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      onClick={() =>
                        updateStatus({
                          payload: { id: order.id, status: "delivered" },
                          reactivityKeys: ["orders"],
                        })
                      }
                    >
                      Bezorgd
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  {AsyncResult.isFailure(result)
                    ? "Bestellingen laden mislukt."
                    : orders
                      ? "Geen bestellingen om te bezorgen."
                      : "Laden…"}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
