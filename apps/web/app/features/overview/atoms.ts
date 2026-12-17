import { RpcClient } from "~/lib/rpc-client";

export const overviewAtom = RpcClient.query("getOverview", undefined, {
  reactivityKeys: ["orders"],
});
