export const DEFAULT_COMMISSION_BPS = 150;

export type PaymentStatus =
  | "created" | "pending" | "confirming" | "paid"
  | "expired" | "underpaid" | "overpaid" | "failed" | "review";

const transitions: Record<PaymentStatus, PaymentStatus[]> = {
  created: ["pending", "expired", "failed"],
  pending: ["confirming", "paid", "underpaid", "overpaid", "expired", "review", "failed"],
  confirming: ["paid", "underpaid", "overpaid", "review", "failed"],
  paid: ["review"],
  expired: ["review"],
  underpaid: ["review", "paid"],
  overpaid: ["review"],
  failed: ["review"],
  review: ["paid", "underpaid", "overpaid", "failed"]
};

export function calculateSplit(
  amountAtomic: string,
  commissionBps = DEFAULT_COMMISSION_BPS
) {
  if (!/^[0-9]+$/.test(amountAtomic) || BigInt(amountAtomic) <= 0n) {
    throw new Error("Amount must be a positive integer in atomic units");
  }
  if (!Number.isInteger(commissionBps) || commissionBps < 0 || commissionBps > 10000) {
    throw new Error("Commission basis points must be between 0 and 10000");
  }

  const amount = BigInt(amountAtomic);
  const commission = amount * BigInt(commissionBps) / 10000n;
  const merchant = amount - commission;

  return {
    amountAtomic: amount.toString(),
    commissionBps,
    commissionAtomic: commission.toString(),
    merchantAmountAtomic: merchant.toString()
  };
}

export function canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return transitions[from]?.includes(to) ?? false;
}

export function assertTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid payment transition: ${from} -> ${to}`);
  }
}

export function classifyPayment(
  expectedAtomic: string,
  receivedAtomic: string
): "paid" | "underpaid" | "overpaid" {
  if (!/^[0-9]+$/.test(expectedAtomic) || !/^[0-9]+$/.test(receivedAtomic)) {
    throw new Error("Amounts must be non-negative integer atomic units");
  }
  const expected = BigInt(expectedAtomic);
  const received = BigInt(receivedAtomic);
  if (expected <= 0n) throw new Error("Expected amount must be positive");
  if (received < expected) return "underpaid";
  if (received > expected) return "overpaid";
  return "paid";
}
