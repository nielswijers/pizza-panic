import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const PIZZAS = [
  "K-Fire",
  "Frost Bite",
  "Sour Shock",
  "Garlic Attack",
  "Cheese Overload",
  "Black Dragon",
];

export const OVEN_COUNT = 4;

export const ORDER_STATUSES = ["received", "in_oven", "on_the_way", "delivered", "burned"] as const;

export const OrderStatus = Schema.Literals(ORDER_STATUSES);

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

const required = (message: string) => Schema.String.check(Schema.isNonEmpty({ message }));

export const CreateOrderInput = Schema.Struct({
  name: required("Vul een naam in."),
  phone: required("Vul een telefoonnummer in."),
  street: required("Vul een straat en huisnummer in."),
  postalCode: Schema.String.check(
    Schema.isPattern(/^[1-9][0-9]{3}\s?[A-Za-z]{2}$/, { message: "Vul een geldige postcode in." }),
  ),
  city: required("Vul een plaats in."),
  pizzas: Schema.Record(Schema.String, Schema.Number).check(
    Schema.makeFilter((pizzas) => {
      const entries = Object.entries(pizzas);
      if (
        entries.some(
          ([pizza, count]) => !PIZZAS.includes(pizza) || !Number.isInteger(count) || count < 0,
        )
      ) {
        return "Ongeldige pizza's.";
      }
      return entries.some(([, count]) => count > 0) ? undefined : "Kies minimaal één pizza.";
    }),
  ),
});

export const ListOrdersInput = Schema.Struct({
  status: Schema.optional(OrderStatus),
  pageIndex: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  pageSize: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 100 })),
});

export const OrderSummary = Schema.Struct({
  id: Schema.String,
  customerName: Schema.String,
  street: Schema.String,
  postalCode: Schema.String,
  city: Schema.String,
  status: OrderStatus,
  statusChangedAt: Schema.String,
  pizzas: Schema.Array(Schema.Struct({ pizza: Schema.String, quantity: Schema.Number })),
});

const OrderId = Schema.String.check(Schema.isUUID());

export const OrderDetail = Schema.Struct({ ...OrderSummary.fields, phone: Schema.String });

export const Courier = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
  /** Number of orders on the way. A courier without any is available. */
  activeOrders: Schema.Number,
});

export class OrderNotFound extends Schema.TaggedError<OrderNotFound>()("OrderNotFound", {}) {}

export const OrderPage = Schema.Struct({
  orders: Schema.Array(OrderSummary),
  total: Schema.Number,
});

export const Overview = Schema.Struct({
  counts: Schema.Record(OrderStatus, Schema.Number),
  /** Orders in a status that has a maximum duration, for the stuck signal. */
  openOrders: Schema.Array(OrderSummary),
});

export class PizzaRpcs extends RpcGroup.make(
  Rpc.make("createOrder", { payload: CreateOrderInput, success: Schema.String }),
  Rpc.make("listOrders", { payload: ListOrdersInput, success: OrderPage }),
  Rpc.make("orderChanges", { stream: true }),
  Rpc.make("listBakeQueue", { payload: Schema.Void, success: Schema.Array(OrderSummary) }),
  Rpc.make("listOvens", {
    payload: Schema.Void,
    success: Schema.Array(Schema.NullOr(OrderSummary)),
  }),
  Rpc.make("bakeOrder", {
    payload: Schema.Struct({ id: OrderId }),
  }),
  Rpc.make("listCouriers", { payload: Schema.Void, success: Schema.Array(Courier) }),
  Rpc.make("listCourierOrders", {
    payload: Schema.Struct({ courierId: Schema.Int }),
    success: Schema.Array(OrderSummary),
  }),
  Rpc.make("getOverview", { payload: Schema.Void, success: Overview }),
  Rpc.make("getOrder", {
    payload: Schema.Struct({ id: OrderId }),
    success: OrderDetail,
    error: OrderNotFound,
  }),
  Rpc.make("updateOrderStatus", {
    payload: Schema.Struct({ id: OrderId, status: OrderStatus }),
    success: OrderDetail,
    error: OrderNotFound,
  }),
) {}
