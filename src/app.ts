import Fastify from "fastify";
import { z } from "zod";
import {
  createTenant,
  createMerchant,
  getMerchant,
  createWallet,
  listWallets,
  type Network,
  type Tenant,
  type Merchant,
  type Wallet
} from "./db.js";

export interface MerchantRepository {
  createTenant(name: string): Promise<Tenant>;
  createMerchant(tenantId: string, name: string): Promise<Merchant>;
  getMerchant(id: string): Promise<Merchant | null>;
  createWallet(
    merchantId: string,
    network: Network,
    address: string,
    label?: string
  ): Promise<Wallet>;
  listWallets(merchantId: string): Promise<Wallet[]>;
}

const databaseRepository: MerchantRepository = {
  createTenant,
  createMerchant,
  getMerchant,
  createWallet,
  listWallets
};

const uuidSchema = z.string().uuid();
const nameSchema = z.string().trim().min(2).max(120);

const tenantSchema = z.object({ name: nameSchema });
const merchantSchema = z.object({
  tenant_id: uuidSchema,
  name: nameSchema
});
const walletSchema = z.object({
  network: z.enum(["stellar", "ethereum", "tron"]),
  address: z.string().trim().min(1).max(128),
  label: z.string().trim().max(80).optional()
});

function validAddress(network: Network, address: string): boolean {
  if (network === "ethereum") {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  }
  if (network === "tron") {
    return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address);
  }
  return /^G[A-Z2-7]{55}$/.test(address);
}

function databaseError(error: unknown, reply: {
  code: (status: number) => { send: (body: unknown) => unknown };
}) {
  const code = (error as { code?: string })?.code;
  if (code === "23505") {
    return reply.code(409).send({ error: "Resource already exists" });
  }
  if (code === "23503") {
    return reply.code(404).send({ error: "Referenced resource was not found" });
  }
  throw error;
}

export function buildApp(options: { repository?: MerchantRepository } = {}) {
  const app = Fastify({ logger: true });
  const repository = options.repository ?? databaseRepository;

  app.get("/health", async () => ({
    status: "ok",
    service: "merchantos-core-api"
  }));

  app.get("/v1", async () => ({
    name: "MerchantOS Core API",
    version: "0.1.0",
    status: "development"
  }));

  app.post("/v1/tenants", async (request, reply) => {
    const parsed = tenantSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "Invalid request",
        details: parsed.error.issues
      });
    }
    try {
      return reply.code(201).send(await repository.createTenant(parsed.data.name));
    } catch (error) {
      return databaseError(error, reply);
    }
  });

  app.post("/v1/merchants", async (request, reply) => {
    const parsed = merchantSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "Invalid request",
        details: parsed.error.issues
      });
    }
    try {
      const merchant = await repository.createMerchant(
        parsed.data.tenant_id,
        parsed.data.name
      );
      return reply.code(201).send(merchant);
    } catch (error) {
      return databaseError(error, reply);
    }
  });

  app.get<{ Params: { id: string } }>(
    "/v1/merchants/:id",
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) {
        return reply.code(400).send({ error: "Invalid merchant ID" });
      }
      const merchant = await repository.getMerchant(request.params.id);
      if (!merchant) {
        return reply.code(404).send({ error: "Merchant not found" });
      }
      return merchant;
    }
  );

  app.post<{ Params: { id: string } }>(
    "/v1/merchants/:id/wallets",
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) {
        return reply.code(400).send({ error: "Invalid merchant ID" });
      }
      const parsed = walletSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: "Invalid request",
          details: parsed.error.issues
        });
      }

      const { network, address, label } = parsed.data;
      if (!validAddress(network, address)) {
        return reply.code(400).send({
          error: "Address format does not match the selected network"
        });
      }

      try {
        const wallet = await repository.createWallet(
          request.params.id,
          network,
          address,
          label
        );
        return reply.code(201).send(wallet);
      } catch (error) {
        return databaseError(error, reply);
      }
    }
  );

  app.get<{ Params: { id: string } }>(
    "/v1/merchants/:id/wallets",
    async (request, reply) => {
      if (!uuidSchema.safeParse(request.params.id).success) {
        return reply.code(400).send({ error: "Invalid merchant ID" });
      }
      if (!await repository.getMerchant(request.params.id)) {
        return reply.code(404).send({ error: "Merchant not found" });
      }
      return { wallets: await repository.listWallets(request.params.id) };
    }
  );

  return app;
}
