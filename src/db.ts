import pg from "pg";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL ??
    "postgresql://merchantos:merchantos_dev_only@localhost:5432/merchantos"
});

export type Network = "stellar" | "ethereum" | "tron";

export interface Tenant {
  id: string;
  name: string;
  createdAt: Date;
}

export interface Merchant {
  id: string;
  tenantId: string;
  name: string;
  createdAt: Date;
}

export interface Wallet {
  id: string;
  merchantId: string;
  network: Network;
  address: string;
  label: string | null;
  createdAt: Date;
}

export async function createTenant(name: string): Promise<Tenant> {
  const result = await pool.query(
    `INSERT INTO tenants(name) VALUES($1)
     RETURNING id, name, created_at AS "createdAt"`,
    [name]
  );
  return result.rows[0] as Tenant;
}

export async function createMerchant(
  tenantId: string,
  name: string
): Promise<Merchant> {
  const result = await pool.query(
    `INSERT INTO merchants(tenant_id, name)
     VALUES($1, $2)
     RETURNING id, tenant_id AS "tenantId", name,
               created_at AS "createdAt"`,
    [tenantId, name]
  );
  return result.rows[0] as Merchant;
}

export async function getMerchant(id: string): Promise<Merchant | null> {
  const result = await pool.query(
    `SELECT id, tenant_id AS "tenantId", name,
            created_at AS "createdAt"
     FROM merchants WHERE id = $1`,
    [id]
  );
  return (result.rows[0] as Merchant | undefined) ?? null;
}

export async function createWallet(
  merchantId: string,
  network: Network,
  address: string,
  label?: string
): Promise<Wallet> {
  const result = await pool.query(
    `INSERT INTO merchant_wallets(merchant_id, network, address, label)
     VALUES($1, $2, $3, $4)
     RETURNING id, merchant_id AS "merchantId", network, address,
               label, created_at AS "createdAt"`,
    [merchantId, network, address, label ?? null]
  );
  return result.rows[0] as Wallet;
}

export async function listWallets(merchantId: string): Promise<Wallet[]> {
  const result = await pool.query(
    `SELECT id, merchant_id AS "merchantId", network, address,
            label, created_at AS "createdAt"
     FROM merchant_wallets
     WHERE merchant_id = $1
     ORDER BY created_at DESC`,
    [merchantId]
  );
  return result.rows as Wallet[];
}
