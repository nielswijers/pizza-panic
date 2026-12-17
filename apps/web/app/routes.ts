import { index, route } from "@react-router/dev/routes";
import type { RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("overview", "routes/overview.tsx"),
  route("orders", "routes/orders.tsx"),
  route("kitchen", "routes/kitchen.tsx"),
  route("couriers", "routes/couriers.tsx"),
  route("couriers/:courierId", "routes/courier-detail.tsx"),
  route("orders/:orderId", "routes/order-detail.tsx"),
] satisfies RouteConfig;
