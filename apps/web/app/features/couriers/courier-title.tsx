import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { PageTitle } from "~/components/page";
import { couriersAtom } from "./atoms";

export function CourierTitle({ courierId }: { courierId: number }) {
  const result = useAtomValue(couriersAtom);
  const courier = AsyncResult.isSuccess(result)
    ? result.value.find(({ id }) => id === courierId)
    : undefined;
  return <PageTitle>{courier?.name ?? "Bezorger"}</PageTitle>;
}
