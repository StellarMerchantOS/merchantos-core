CREATE TABLE IF NOT EXISTS merchant_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  network TEXT NOT NULL CHECK (network IN ('stellar', 'ethereum', 'tron')),
  address TEXT NOT NULL,
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (merchant_id, network, address)
);

CREATE INDEX IF NOT EXISTS merchant_wallets_merchant_idx
  ON merchant_wallets(merchant_id);
