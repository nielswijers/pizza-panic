import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Courier } from "./couriers.ts";
import {
  CreateOrderInput,
  ListOrdersInput,
  OrderDetail,
  OrderId,
  OrderNotFound,
  OrderPage,
  OrderStatus,
  OrderSummary,
} from "./orders.ts";
import { Overview } from "./overview.ts";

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
