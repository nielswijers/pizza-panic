import { createServer } from "node:http";
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { PizzaRpcs } from "@pizza-panic/shared";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpMiddleware } from "effect/http";
import { RpcSerialization, RpcServer } from "effect/rpc";

const PizzaHandlers = PizzaRpcs.toLayer({
  ping: () => Effect.succeed("pong" as const),
});

const RpcRoute = RpcServer.layerHttp({ group: PizzaRpcs, path: "/rpc", protocol: "http" }).pipe(
  Layer.provide(PizzaHandlers),
  Layer.provide(RpcSerialization.layerJson),
);

const Server = HttpRouter.serve(RpcRoute, { middleware: HttpMiddleware.cors() }).pipe(
  Layer.provide(NodeHttpServer.layer(createServer, { port: 3001 })),
);

NodeRuntime.runMain(Layer.launch(Server));
