import { Page, PageDescription, PageTitle } from "~/components/page";
import { CourierList } from "~/features/couriers/courier-list";

export function meta() {
  return [{ title: "Bezorgers · Pizza Panic" }];
}

export default function Couriers() {
  return (
    <Page>
      <PageTitle>Bezorgers</PageTitle>
      <PageDescription>
        Kies een bezorger om de bestellingen van die bezorger te zien.
      </PageDescription>
      <CourierList />
    </Page>
  );
}
