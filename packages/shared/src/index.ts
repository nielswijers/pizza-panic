import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const PIZZAS = [
  "K-Fire",
  "Frost Bite",
  "Sour Shock",
  "Garlic Attack",
  "Cheese Overload",
  "Black Dragon",
];

const required = (message: string) => Schema.String.check(Schema.isNonEmpty({ message }));

export const CreateOrderInput = Schema.Struct({
  name: required("Vul een naam in."),
  phone: required("Vul een telefoonnummer in."),
  street: required("Vul een straat en huisnummer in."),
  postalCode: Schema.String.check(
    Schema.isPattern(/^[1-9][0-9]{3}\s?[A-Za-z]{2}$/, { message: "Vul een geldige postcode in." }),
  ),
  city: required("Vul een plaats in."),
  pizzas: Schema.Record(Schema.String, Schema.Number).check(
    Schema.makeFilter((pizzas) => {
      const entries = Object.entries(pizzas);
      if (
        entries.some(
          ([pizza, count]) => !PIZZAS.includes(pizza) || !Number.isInteger(count) || count < 0,
        )
      ) {
        return "Ongeldige pizza's.";
      }
      return entries.some(([, count]) => count > 0) ? undefined : "Kies minimaal één pizza.";
    }),
  ),
});

export class PizzaRpcs extends RpcGroup.make(
  Rpc.make("createOrder", { payload: CreateOrderInput, success: Schema.String }),
) {}
