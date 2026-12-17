import { RpcClient } from "~/lib/rpc-client";

/** One entry per oven: the order in it, or null when it is free. */
export const ovensAtom = RpcClient.query("listOvens", undefined, { reactivityKeys: ["orders"] });
