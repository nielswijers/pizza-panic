import { Page, PageHeader } from "~/components/page";
import { NewOrderDialog } from "~/features/orders/new-order-dialog";
import { OrdersTable } from "~/features/orders/orders-table";

export function meta() {
  return [{ title: "Bestellingen · Pizza Panic" }];
}

export default function Orders() {
  return (
    <Page>
      <PageHeader title="Bestellingen" actions={<NewOrderDialog />} />
      <OrdersTable />
    </Page>
  );
}
