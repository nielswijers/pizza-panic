import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { Button } from "~/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { formatPizzas } from "~/features/orders/format";
import { StuckSignal } from "~/features/orders/stuck-signal";
import { RpcClient } from "~/lib/rpc-client";

export function CourierOrdersTable({ courierId }: { courierId: number }) {
  const result = useAtomValue(
    RpcClient.query("listCourierOrders", { courierId }, { reactivityKeys: ["orders"] }),
  );
  const orders = AsyncResult.isSuccess(result) ? result.value : undefined;
  const updateStatus = useAtomSet(RpcClient.mutation("updateOrderStatus"));

  return (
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
                <TableCell>{formatPizzas(order.pizzas)}</TableCell>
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
  );
}
