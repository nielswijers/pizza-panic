import { Context, Effect, Layer, PubSub, Stream } from "effect";

/** Published after every order change; subscribers refetch what they show. */
export class OrderChanges extends Context.Service<OrderChanges>()("OrderChanges", {
  make: PubSub.unbounded<void>(),
}) {
  static readonly layer = Layer.effect(this, this.make);
}

export const notifyChange = Effect.gen(function* () {
  yield* PubSub.publish(yield* OrderChanges, undefined);
});

export const orderChanges = () =>
  Stream.unwrap(
    Effect.gen(function* () {
      return Stream.fromPubSub(yield* OrderChanges);
    }),
  );
