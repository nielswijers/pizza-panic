import type { OrderStatus, OrderSummary } from "@pizza-panic/shared";

export const STATUS_LABELS: Record<typeof OrderStatus.Type, string> = {
  received: "Ontvangen",
  in_oven: "In de oven",
  on_the_way: "Onderweg",
  delivered: "Bezorgd",
  burned: "Verbrand",
};

/** "2× K-Fire, 1× Frost Bite" */
export const formatPizzas = (pizzas: (typeof OrderSummary.Type)["pizzas"]) =>
  pizzas.map(({ pizza, quantity }) => `${quantity}× ${pizza}`).join(", ");
