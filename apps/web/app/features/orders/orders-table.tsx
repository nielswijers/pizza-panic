import { useAtomValue } from "@effect/atom-react";
import {
  createColumnHelper,
  rowPaginationFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type { PaginationState, Updater } from "@tanstack/react-table";
import { ListOrdersInput, ORDER_STATUSES } from "@pizza-panic/shared";
import type { OrderStatus, OrderSummary } from "@pizza-panic/shared";
import { Schema } from "effect";
import { Atom, AsyncResult } from "effect/reactivity";
import { Link, useSearchParams } from "react-router";
import { Button } from "~/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { RpcClient } from "~/lib/rpc-client";
import { formatPizzas, STATUS_LABELS } from "./format";
import { StuckSignal } from "./stuck-signal";

const STATUS_FILTER_ITEMS: ReadonlyArray<{
  value: typeof OrderStatus.Type | "all";
  label: string;
}> = [
  { value: "all", label: "Alle statussen" },
  ...ORDER_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
];

type Order = typeof OrderSummary.Type;

const PAGE_SIZE = 10;
const NO_ORDERS: ReadonlyArray<Order> = [];

const ordersAtom = Atom.family((key: string) =>
  RpcClient.query(
    "listOrders",
    Schema.decodeUnknownSync(Schema.fromJsonString(ListOrdersInput))(key),
    {
      reactivityKeys: ["orders"],
    },
  ),
);

const features = tableFeatures({ rowPaginationFeature });
const columnHelper = createColumnHelper<typeof features, Order>();
const columns = columnHelper.columns([
  columnHelper.display({
    id: "signal",
    header: "",
    cell: ({ row }) => (
      <StuckSignal status={row.original.status} statusChangedAt={row.original.statusChangedAt} />
    ),
  }),
  columnHelper.accessor("customerName", {
    header: "Klant",
    cell: ({ row }) => (
      <Link to={`/orders/${row.original.id}`} className="font-medium hover:underline">
        {row.original.customerName}
      </Link>
    ),
  }),
  columnHelper.accessor((order) => `${order.street}, ${order.postalCode} ${order.city}`, {
    id: "address",
    header: "Adres",
  }),
  columnHelper.accessor((order) => formatPizzas(order.pizzas), {
    id: "pizzas",
    header: "Pizza's",
  }),
  columnHelper.accessor((order) => STATUS_LABELS[order.status], {
    id: "status",
    header: "Status",
  }),
  columnHelper.accessor(
    (order) =>
      new Date(order.statusChangedAt).toLocaleString("nl-NL", {
        dateStyle: "short",
        timeStyle: "short",
      }),
    { id: "statusChangedAt", header: "Sinds" },
  ),
]);

export function OrdersTable() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get("status");
  const status: typeof OrderStatus.Type | "all" =
    ORDER_STATUSES.find((candidate) => candidate === statusParam) ?? "all";
  const pageParam = Number(searchParams.get("page"));
  const pagination: PaginationState = {
    pageIndex: Number.isInteger(pageParam) && pageParam > 1 ? pageParam - 1 : 0,
    pageSize: PAGE_SIZE,
  };
  const updateParams = (nextStatus: typeof status, pageIndex: number) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (nextStatus === "all") {
          next.delete("status");
        } else {
          next.set("status", nextStatus);
        }
        if (pageIndex === 0) {
          next.delete("page");
        } else {
          next.set("page", String(pageIndex + 1));
        }
        return next;
      },
      { replace: true },
    );
  const result = useAtomValue(
    ordersAtom(
      JSON.stringify({
        status: status === "all" ? undefined : status,
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
      }),
    ),
  );
  const page = AsyncResult.isSuccess(result) ? result.value : undefined;
  const table = useTable({
    features,
    columns,
    data: page?.orders ?? NO_ORDERS,
    rowCount: page?.total ?? 0,
    manualPagination: true,
    state: { pagination },
    onPaginationChange: (updater: Updater<PaginationState>) =>
      updateParams(
        status,
        (typeof updater === "function" ? updater(pagination) : updater).pageIndex,
      ),
  });

  return (
    <div className="flex flex-col gap-4">
      <Select
        items={STATUS_FILTER_ITEMS}
        value={status}
        onValueChange={(value) => {
          updateParams(value ?? "all", 0);
        }}
      >
        <SelectTrigger className="w-48" aria-label="Filter op status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_FILTER_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} className="group">
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  {AsyncResult.isFailure(result)
                    ? "Bestellingen laden mislukt."
                    : page
                      ? "Geen bestellingen gevonden."
                      : "Laden…"}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          Pagina {pagination.pageIndex + 1} van {Math.max(1, table.getPageCount())}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Vorige
          </Button>
          <Button
            variant="outline"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Volgende
          </Button>
        </div>
      </div>
    </div>
  );
}
