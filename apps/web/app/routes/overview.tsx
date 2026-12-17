import { Page, PageTitle } from "~/components/page";
import { Occupancy } from "~/features/overview/occupancy";
import { StatusCounts } from "~/features/overview/status-counts";
import { StuckOrders } from "~/features/overview/stuck-orders";

export function meta() {
  return [{ title: "Overzicht · Pizza Panic" }];
}

export default function Overview() {
  return (
    <Page className="gap-6">
      <PageTitle>Overzicht</PageTitle>
      <StatusCounts />
      <Occupancy />
      <StuckOrders />
    </Page>
  );
}
