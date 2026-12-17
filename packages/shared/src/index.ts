import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export class PizzaRpcs extends RpcGroup.make(
  Rpc.make("ping", { success: Schema.Literal("pong") }),
) {}
