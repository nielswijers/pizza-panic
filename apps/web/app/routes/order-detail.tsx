import { Page, PageBackLink } from "~/components/page";
import { OrderDetails } from "~/features/orders/order-details";
import type { Route } from "./+types/order-detail";

export function meta() {
  return [{ title: "Bestelling · Pizza Panic" }];
}

export default function OrderDetail({ params }: Route.ComponentProps) {
  return (
    <Page className="max-w-lg">
      <PageBackLink to="/orders">Bestellingen</PageBackLink>
      <OrderDetails orderId={params.orderId} />
    </Page>
  );
}
