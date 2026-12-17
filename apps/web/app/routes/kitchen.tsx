import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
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
import { PizzaClient, STATUS_LABELS } from "~/lib/pizza-client";

const ovensAtom = PizzaClient.query("listOvens", undefined, { reactivityKeys: ["orders"] });

const bakeQueueAtom = PizzaClient.query("listBakeQueue", undefined, {
  reactivityKeys: ["orders"],
});

export function meta() {
  return [{ title: "Keuken · Pizza Panic" }];
}

export default function Kitchen() {
  const result = useAtomValue(bakeQueueAtom);
  const orders = AsyncResult.isSuccess(result) ? result.value : undefined;
  const ovensResult = useAtomValue(ovensAtom);
  const ovens = AsyncResult.isSuccess(ovensResult) ? ovensResult.value : undefined;
  const bake = useAtomSet(PizzaClient.mutation("bakeOrder"));
  const updateStatus = useAtomSet(PizzaClient.mutation("updateOrderStatus"));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Keuken</h1>
      <p className="text-sm text-muted-foreground">
        Te bakken bestellingen. Verbrande bestellingen staan bovenaan, daarna de langst wachtende.
      </p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(ovens ?? [null, null, null, null]).map((order, index) => (
          <div key={index} className="flex min-h-32 flex-col gap-2 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Oven {index + 1}</h2>
              {order && (
                <StuckSignal status={order.status} statusChangedAt={order.statusChangedAt} />
              )}
            </div>
            {order ? (
              <>
                <div className="text-sm">
                  <Link to={`/orders/${order.id}`} className="font-medium hover:underline">
                    {order.customerName}
                  </Link>
                  <div className="text-muted-foreground">
                    {order.pizzas.map(({ pizza, quantity }) => `${quantity}× ${pizza}`).join(", ")}
                  </div>
                </div>
                <div className="mt-auto flex gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      updateStatus({
                        payload: { id: order.id, status: "on_the_way" },
                        reactivityKeys: ["orders"],
                      })
                    }
                  >
                    Klaar
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      updateStatus({
                        payload: { id: order.id, status: "burned" },
                        reactivityKeys: ["orders"],
                      })
                    }
                  >
                    Verbrand
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{ovens ? "Vrij" : "Laden…"}</p>
            )}
          </div>
        ))}
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead />
              <TableHead>Klant</TableHead>
              <TableHead>Pizza&apos;s</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Sinds</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders?.length ? (
              orders.map((order) => (
                <TableRow key={order.id} className="group">
                  <TableCell>
                    <StuckSignal status={order.status} statusChangedAt={order.statusChangedAt} />
                  </TableCell>
                  <TableCell>
                    <Link to={`/orders/${order.id}`} className="font-medium hover:underline">
                      {order.customerName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {order.pizzas.map(({ pizza, quantity }) => `${quantity}× ${pizza}`).join(", ")}
                  </TableCell>
                  <TableCell>{STATUS_LABELS[order.status]}</TableCell>
                  <TableCell>
                    {new Date(order.statusChangedAt).toLocaleTimeString("nl-NL", {
                      timeStyle: "short",
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      disabled={!ovens || ovens.every(Boolean)}
                      onClick={() =>
                        bake({ payload: { id: order.id }, reactivityKeys: ["orders"] })
                      }
                    >
                      Bakken
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  {AsyncResult.isFailure(result)
                    ? "Bestellingen laden mislukt."
                    : orders
                      ? "Niets te bakken."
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
