import { RpcClient } from "~/lib/rpc-client";

export const couriersAtom = RpcClient.query("listCouriers", undefined, {
  reactivityKeys: ["orders"],
});
