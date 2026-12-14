import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

describe("MerchantOS API", () => {
  it("returns a healthy status", async () => {
    const app = buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/health"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: "ok",
      service: "merchantos-core-api"
    });

    await app.close();
  });

  it("exposes API information", async () => {
    const app = buildApp();
    const response = await app.inject({
      method: "GET",
      url: "/v1"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().name).toBe("MerchantOS Core API");

    await app.close();
  });
});
