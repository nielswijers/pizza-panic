import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { MinusIcon, PlusIcon } from "lucide-react";
import { useAtomValue } from "@effect/atom-react";
import { PizzaRpcs } from "@pizza-panic/shared";
import { AsyncResult, AtomRpc } from "effect/reactivity";
import { FetchHttpClient } from "effect/http";
import { Layer } from "effect";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

class PizzaClient extends AtomRpc.Service<PizzaClient>()("PizzaClient", {
  group: PizzaRpcs,
  protocol: RpcClient.layerProtocolHttp({ url: "http://localhost:3001/rpc" }).pipe(
    Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]),
  ),
}) {}

const pingAtom = PizzaClient.query("ping", undefined);

const PIZZAS = [
  "K-Fire",
  "Frost Bite",
  "Sour Shock",
  "Garlic Attack",
  "Cheese Overload",
  "Black Dragon",
];

function NewOrderDialog() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const change = (pizza: string, delta: number) =>
    setCounts((prev) => ({ ...prev, [pizza]: Math.max(0, (prev[pizza] ?? 0) + delta) }));

  return (
    <Dialog.Root onOpenChangeComplete={(open) => !open && setCounts({})}>
      <Dialog.Trigger render={<Button />}>
        <PlusIcon /> Bestelling toevoegen
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-background p-6 shadow-lg transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0">
          <Dialog.Title className="text-lg font-semibold">Nieuwe bestelling</Dialog.Title>
          <form className="mt-4 flex flex-col gap-4" onSubmit={(event) => event.preventDefault()}>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Klant</legend>
              <Input name="name" placeholder="Naam" required />
              <Input name="phone" type="tel" placeholder="Telefoonnummer" required />
              <Input name="street" placeholder="Straat en huisnummer" required />
              <div className="grid grid-cols-[1fr_2fr] gap-2">
                <Input name="postalCode" placeholder="Postcode" required />
                <Input name="city" placeholder="Plaats" required />
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-1 text-sm font-medium">Pizza&apos;s</legend>
              <div className="grid grid-cols-2 gap-2">
                {PIZZAS.map((pizza) => (
                  <div key={pizza} className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 justify-between"
                      onClick={() => change(pizza, 1)}
                    >
                      {pizza}
                      <span className="font-semibold tabular-nums">{counts[pizza] ?? 0}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`${pizza} verwijderen`}
                      disabled={!counts[pizza]}
                      onClick={() => change(pizza, -1)}
                    >
                      <MinusIcon />
                    </Button>
                  </div>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2">
              <Dialog.Close render={<Button type="button" variant="outline" />}>
                Annuleren
              </Dialog.Close>
              <Button type="submit">Opslaan</Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function meta() {
  return [{ title: "Bestellingen · Pizza Panic" }];
}

export default function Orders() {
  const ping = useAtomValue(pingAtom);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Bestellingen</h1>
        <NewOrderDialog />
      </div>
      <p>
        Server:{" "}
        {AsyncResult.match(ping, {
          onInitial: () => "laden…",
          onFailure: () => "niet bereikbaar",
          onSuccess: (success) => success.value,
        })}
      </p>
    </div>
  );
}
