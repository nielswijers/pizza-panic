import { Page, PageDescription, PageTitle } from "~/components/page";
import { BakeQueueTable } from "~/features/kitchen/bake-queue-table";
import { OvenGrid } from "~/features/kitchen/oven-grid";

export function meta() {
  return [{ title: "Keuken · Pizza Panic" }];
}

export default function Kitchen() {
  return (
    <Page>
      <PageTitle>Keuken</PageTitle>
      <PageDescription>
        Te bakken bestellingen. Verbrande bestellingen staan bovenaan, daarna de langst wachtende.
      </PageDescription>
      <OvenGrid />
      <BakeQueueTable />
    </Page>
  );
}
