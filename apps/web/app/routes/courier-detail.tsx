import { Page, PageBackLink } from "~/components/page";
import { CourierOrdersTable } from "~/features/couriers/courier-orders-table";
import { CourierTitle } from "~/features/couriers/courier-title";
import type { Route } from "./+types/courier-detail";

export function meta() {
  return [{ title: "Bezorger · Pizza Panic" }];
}

export default function CourierDetail({ params }: Route.ComponentProps) {
  const courierId = Number(params.courierId);
  return (
    <Page>
      <PageBackLink to="/couriers">Bezorgers</PageBackLink>
      <CourierTitle courierId={courierId} />
      <CourierOrdersTable courierId={courierId} />
    </Page>
  );
}
