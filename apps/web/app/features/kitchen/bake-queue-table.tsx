import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { formatPizzas, STATUS_LABELS } from "~/features/orders/format";
import { StuckSignal } from "~/features/orders/stuck-signal";
import { RpcClient } from "~/lib/rpc-client";
import { ovensAtom } from "./atoms";

const bakeQueueAtom = RpcClient.query("listBakeQueue", undefined, {
  reactivityKeys: ["orders"],
});

export function BakeQueueTable() {
  const result = useAtomValue(bakeQueueAtom);
  const orders = AsyncResult.isSuccess(result) ? result.value : undefined;
  const ovensResult = useAtomValue(ovensAtom);
  const ovens = AsyncResult.isSuccess(ovensResult) ? ovensResult.value : undefined;
  const bake = useAtomSet(RpcClient.mutation("bakeOrder"));

  return (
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
                <TableCell>{formatPizzas(order.pizzas)}</TableCell>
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
                    onClick={() => bake({ payload: { id: order.id }, reactivityKeys: ["orders"] })}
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
  );
}
