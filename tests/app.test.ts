import { describe, expect, it } from "vitest";
import { buildApp, type MerchantRepository } from "../src/app.js";
import type { Merchant, Network, Tenant, Wallet } from "../src/db.js";

const tenantId = "11111111-1111-4111-8111-111111111111";
const merchantId = "22222222-2222-4222-8222-222222222222";

function makeRepository(): MerchantRepository {
  const tenant: Tenant = {
    id: tenantId, name: "Test Tenant", createdAt: new Date()
  };
  const merchant: Merchant = {
    id: merchantId, tenantId, name: "Test Merchant", createdAt: new Date()
  };
  const wallets: Wallet[] = [];

  return {
    async createTenant(name) {
      return { ...tenant, name };
    },
    async createMerchant(id, name) {
      return { ...merchant, tenantId: id, name };
    },
    async getMerchant(id) {
      return id === merchantId ? merchant : null;
    },
    async createWallet(id, network: Network, address, label) {
      const wallet: Wallet = {
        id: "33333333-3333-4333-8333-333333333333",
        merchantId: id, network, address, label: label ?? null,
        createdAt: new Date()
      };
      wallets.push(wallet);
      return wallet;
    },
    async listWallets(id) {
      return wallets.filter((wallet) => wallet.merchantId === id);
    }
  };
}

describe("MerchantOS API", () => {
  it("returns a healthy status", async () => {
    const app = buildApp();
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json().status).toBe("ok");
    await app.close();
  });

  it("exposes API information", async () => {
    const app = buildApp();
    const response = await app.inject({ method: "GET", url: "/v1" });
    expect(response.statusCode).toBe(200);
    expect(response.json().name).toBe("MerchantOS Core API");
    await app.close();
  });

  it("creates a tenant", async () => {
    const app = buildApp({ repository: makeRepository() });
    const response = await app.inject({
      method: "POST", url: "/v1/tenants",
      payload: { name: "Test Tenant" }
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().name).toBe("Test Tenant");
    await app.close();
  });

  it("rejects an invalid merchant request", async () => {
    const app = buildApp({ repository: makeRepository() });
    const response = await app.inject({
      method: "POST", url: "/v1/merchants",
      payload: { tenant_id: "not-a-uuid", name: "Test Merchant" }
    });
    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("creates a merchant under a tenant", async () => {
    const app = buildApp({ repository: makeRepository() });
    const response = await app.inject({
      method: "POST", url: "/v1/merchants",
      payload: { tenant_id: tenantId, name: "Test Merchant" }
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().tenantId).toBe(tenantId);
    await app.close();
  });

  it("registers a valid Ethereum public wallet", async () => {
    const app = buildApp({ repository: makeRepository() });
    const response = await app.inject({
      method: "POST",
      url: `/v1/merchants/${merchantId}/wallets`,
      payload: {
        network: "ethereum",
        address: "0x1234567890123456789012345678901234567890",
        label: "Main wallet"
      }
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().network).toBe("ethereum");
    await app.close();
  });

  it("rejects an address with the wrong network format", async () => {
    const app = buildApp({ repository: makeRepository() });
    const response = await app.inject({
      method: "POST",
      url: `/v1/merchants/${merchantId}/wallets`,
      payload: { network: "ethereum", address: "not-an-address" }
    });
    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("lists registered wallets", async () => {
    const app = buildApp({ repository: makeRepository() });
    const response = await app.inject({
      method: "GET",
      url: `/v1/merchants/${merchantId}/wallets`
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().wallets).toEqual([]);
    await app.close();
  });
});
