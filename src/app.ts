import Fastify from "fastify";

export function buildApp() {
  const app = Fastify({ logger: true });

  app.get("/health", async () => ({
    status: "ok",
    service: "merchantos-core-api"
  }));

  app.get("/v1", async () => ({
    name: "MerchantOS Core API",
    version: "0.1.0",
    status: "development"
  }));

  return app;
}
