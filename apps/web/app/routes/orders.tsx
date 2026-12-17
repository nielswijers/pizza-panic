import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useAtomSet } from "@effect/atom-react";
import { CreateOrderInput, PIZZAS, PizzaRpcs } from "@pizza-panic/shared";
import { Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { AtomRpc } from "effect/reactivity";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Dialog } from "@base-ui/react/dialog";
import { MinusIcon, PlusIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";

class PizzaClient extends AtomRpc.Service<PizzaClient>()("PizzaClient", {
  group: PizzaRpcs,
  protocol: RpcClient.layerProtocolHttp({ url: "http://localhost:3001/rpc" }).pipe(
    Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]),
  ),
}) {}

function NewOrderDialog() {
  const [open, setOpen] = useState(false);
  const createOrder = useAtomSet(PizzaClient.mutation("createOrder"), { mode: "promiseExit" });
  const form = useForm<typeof CreateOrderInput.Encoded, unknown, typeof CreateOrderInput.Type>({
    resolver: standardSchemaResolver(Schema.toStandardSchemaV1(CreateOrderInput)),
    defaultValues: {
      name: "",
      phone: "",
      street: "",
      postalCode: "",
      city: "",
      pizzas: {},
    },
  });
  const onSubmit = form.handleSubmit(async (payload) => {
    const exit = await createOrder({ payload });
    if (exit._tag === "Success") {
      setOpen(false);
    } else {
      form.setError("root", { message: "Opslaan mislukt. Probeer het opnieuw." });
    }
  });

  return (
    <Dialog.Root
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => !isOpen && form.reset()}
    >
      <Dialog.Trigger render={<Button />}>
        <PlusIcon /> Bestelling toevoegen
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-background p-6 shadow-lg transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0">
          <Dialog.Title className="text-lg font-semibold">Nieuwe bestelling</Dialog.Title>
          <form className="mt-4 flex flex-col gap-4" onSubmit={(event) => void onSubmit(event)}>
            <FieldSet>
              <FieldGroup className="gap-3">
                {(
                  [
                    ["name", "Naam"],
                    ["phone", "Telefoonnummer"],
                    ["street", "Straat en huisnummer"],
                  ] as const
                ).map(([name, label]) => (
                  <Controller
                    key={name}
                    name={name}
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor={`order-${name}`}>{label}</FieldLabel>
                        <Input
                          {...field}
                          id={`order-${name}`}
                          type={name === "phone" ? "tel" : "text"}
                          aria-invalid={fieldState.invalid}
                        />
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />
                ))}
                <div className="grid grid-cols-[1fr_2fr] gap-3">
                  {(
                    [
                      ["postalCode", "Postcode"],
                      ["city", "Plaats"],
                    ] as const
                  ).map(([name, label]) => (
                    <Controller
                      key={name}
                      name={name}
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor={`order-${name}`}>{label}</FieldLabel>
                          <Input
                            {...field}
                            id={`order-${name}`}
                            aria-invalid={fieldState.invalid}
                          />
                          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                        </Field>
                      )}
                    />
                  ))}
                </div>
              </FieldGroup>
            </FieldSet>
            <Controller
              name="pizzas"
              control={form.control}
              render={({ field, fieldState }) => {
                const change = (pizza: string, delta: number) =>
                  field.onChange({
                    ...field.value,
                    [pizza]: Math.max(0, (field.value[pizza] ?? 0) + delta),
                  });
                return (
                  <FieldSet data-invalid={fieldState.invalid}>
                    <FieldLegend variant="label">Pizza&apos;s</FieldLegend>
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
                            <span className="font-semibold tabular-nums">
                              {field.value[pizza] ?? 0}
                            </span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`${pizza} verwijderen`}
                            disabled={!field.value[pizza]}
                            onClick={() => change(pizza, -1)}
                          >
                            <MinusIcon />
                          </Button>
                        </div>
                      ))}
                    </div>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </FieldSet>
                );
              }}
            />
            {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}
            <div className="flex justify-end gap-2">
              <Dialog.Close render={<Button type="button" variant="outline" />}>
                Annuleren
              </Dialog.Close>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Opslaan
              </Button>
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
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Bestellingen</h1>
        <NewOrderDialog />
      </div>
    </div>
  );
}
