import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useAtomSet, useAtomValue } from "@effect/atom-react";
import {
  createColumnHelper,
  rowPaginationFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type { PaginationState, Updater } from "@tanstack/react-table";
import { CreateOrderInput, ListOrdersInput, ORDER_STATUSES, PIZZAS } from "@pizza-panic/shared";
import type { OrderStatus, OrderSummary } from "@pizza-panic/shared";
import { Schema } from "effect";
import { Atom, AsyncResult } from "effect/reactivity";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Dialog } from "@base-ui/react/dialog";
import { MinusIcon, PlusIcon } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { Button } from "~/components/ui/button";
import { PizzaClient, STATUS_LABELS } from "~/lib/pizza-client";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "~/components/ui/field";
import { StuckSignal } from "~/components/stuck-signal";
import { Input } from "~/components/ui/input";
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
  PizzaClient.query(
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
  columnHelper.accessor(
    (order) => order.pizzas.map(({ pizza, quantity }) => `${quantity}× ${pizza}`).join(", "),
    { id: "pizzas", header: "Pizza's" },
  ),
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

function OrdersTable() {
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
    <div className="mt-4 flex flex-col gap-4">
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

function NewOrderDialog() {
  const [open, setOpen] = useState(false);
  const createOrder = useAtomSet(PizzaClient.mutation("createOrder"), { mode: "promiseExit" });
  const form = useForm<typeof CreateOrderInput.Encoded, unknown, typeof CreateOrderInput.Type>({
    resolver: standardSchemaResolver(Schema.toStandardSchemaV1(CreateOrderInput)),
    defaultValues: {
      name: "",
      phone: "",
      street: "",
      postalCode: "",
      city: "",
      pizzas: {},
    },
  });
  const onSubmit = form.handleSubmit(async (payload) => {
    const exit = await createOrder({ payload, reactivityKeys: ["orders"] });
    if (exit._tag === "Success") {
      setOpen(false);
    } else {
      form.setError("root", { message: "Opslaan mislukt. Probeer het opnieuw." });
    }
  });

  return (
    <Dialog.Root
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => !isOpen && form.reset()}
    >
      <Dialog.Trigger render={<Button />}>
        <PlusIcon /> Bestelling toevoegen
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-background p-6 shadow-lg transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0">
          <Dialog.Title className="text-lg font-semibold">Nieuwe bestelling</Dialog.Title>
          <form className="mt-4 flex flex-col gap-4" onSubmit={(event) => void onSubmit(event)}>
            <FieldSet>
              <FieldGroup className="gap-3">
                {(
                  [
                    ["name", "Naam"],
                    ["phone", "Telefoonnummer"],
                    ["street", "Straat en huisnummer"],
                  ] as const
                ).map(([name, label]) => (
                  <Controller
                    key={name}
                    name={name}
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={`order-${name}`}>{label}</FieldLabel>
                        <Input
                          {...field}
                          id={`order-${name}`}
                          type={name === "phone" ? "tel" : "text"}
                          aria-invalid={fieldState.invalid}
                        />
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />
                ))}
                <div className="grid grid-cols-[1fr_2fr] gap-3">
                  {(
                    [
                      ["postalCode", "Postcode"],
                      ["city", "Plaats"],
                    ] as const
                  ).map(([name, label]) => (
                    <Controller
                      key={name}
                      name={name}
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor={`order-${name}`}>{label}</FieldLabel>
                          <Input
                            {...field}
                            id={`order-${name}`}
                            aria-invalid={fieldState.invalid}
                          />
                          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                        </Field>
                      )}
                    />
                  ))}
                </div>
              </FieldGroup>
            </FieldSet>
            <Controller
              name="pizzas"
              control={form.control}
              render={({ field, fieldState }) => {
                const change = (pizza: string, delta: number) =>
                  field.onChange({
                    ...field.value,
                    [pizza]: Math.max(0, (field.value[pizza] ?? 0) + delta),
                  });
                return (
                  <FieldSet data-invalid={fieldState.invalid}>
                    <FieldLegend variant="label">Pizza&apos;s</FieldLegend>
                    <div className="grid grid-cols-2 gap-2">
                      {PIZZAS.map((pizza) => (
                        <div key={pizza} className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            className="flex-1 justify-between"
                            onClick={() => change(pizza, 1)}
                          >
                            {pizza}
                            <span className="font-semibold tabular-nums">
                              {field.value[pizza] ?? 0}
                            </span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`${pizza} verwijderen`}
                            disabled={!field.value[pizza]}
                            onClick={() => change(pizza, -1)}
                          >
                            <MinusIcon />
                          </Button>
                        </div>
                      ))}
                    </div>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </FieldSet>
                );
              }}
            />
            {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}
            <div className="flex justify-end gap-2">
              <Dialog.Close render={<Button type="button" variant="outline" />}>
                Annuleren
              </Dialog.Close>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Opslaan
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function meta() {
  return [{ title: "Bestellingen · Pizza Panic" }];
}

export default function Orders() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Bestellingen</h1>
        <NewOrderDialog />
      </div>
      <OrdersTable />
    </div>
  );
}
