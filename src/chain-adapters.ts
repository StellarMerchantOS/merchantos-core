export type SupportedNetwork = "stellar" | "ethereum" | "tron";

export interface TransferObservation {
  transactionHash: string;
  network: SupportedNetwork;
  assetId: string;
  destination: string;
  amountAtomic: string;
  confirmed: boolean;
  confirmations: number;
  blockReference: string;
}

export interface ChainAdapter {
  readonly network: SupportedNetwork;
  observeTransaction(transactionHash: string): Promise<TransferObservation | null>;
  verifyFinality(observation: TransferObservation): Promise<boolean>;
}

/**
 * Production adapters must verify chain, token/issuer, destination,
 * exact atomic amount, transaction success, payment reference and finality.
 * No adapter is enabled until its implementation and testnet suite exist.
 */
export function requireConfiguredAdapter(
  adapters: Partial<Record<SupportedNetwork, ChainAdapter>>,
  network: SupportedNetwork
): ChainAdapter {
  const adapter = adapters[network];
  if (!adapter) {
    throw new Error(`Chain adapter is not configured: ${network}`);
  }
  return adapter;
}
