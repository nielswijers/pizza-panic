import { Schema } from "effect";

export const Courier = Schema.Struct({
  id: Schema.Number,
  name: Schema.String,
  /** Number of orders on the way. A courier without any is available. */
  activeOrders: Schema.Number,
});
