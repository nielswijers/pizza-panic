import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { Link } from "react-router";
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

const bakeQueueAtom = PizzaClient.query("listBakeQueue", undefined, {
  reactivityKeys: ["orders"],
});

export function meta() {
  return [{ title: "Keuken · Pizza Panic" }];
}

export default function Kitchen() {
  const result = useAtomValue(bakeQueueAtom);
  const orders = AsyncResult.isSuccess(result) ? result.value : undefined;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Keuken</h1>
      <p className="text-sm text-muted-foreground">
        Te bakken bestellingen. Verbrande bestellingen staan bovenaan, daarna de langst wachtende.
      </p>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead />
              <TableHead>Klant</TableHead>
              <TableHead>Pizza&apos;s</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Sinds</TableHead>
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
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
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
