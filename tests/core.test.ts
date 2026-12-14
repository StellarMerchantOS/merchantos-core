import { describe, expect, it } from "vitest";
import {
  calculateSplit, classifyPayment, canTransition, assertTransition
} from "../src/core.js";
import {
  createApiKey, verifyApiKey, signWebhook, verifyWebhookSignature
} from "../src/security.js";
import { requireConfiguredAdapter } from "../src/chain-adapters.js";

describe("commission arithmetic", () => {
  it("splits 10000 atomic units at 1.5 percent", () => {
    expect(calculateSplit("10000")).toEqual({
      amountAtomic: "10000",
      commissionBps: 150,
      commissionAtomic: "150",
      merchantAmountAtomic: "9850"
    });
  });

  it("uses integer arithmetic for very large amounts", () => {
    const result = calculateSplit("999999999999999999999999999");
    expect(BigInt(result.commissionAtomic) + BigInt(result.merchantAmountAtomic))
      .toBe(999999999999999999999999999n);
  });

  it("rejects invalid amounts and commission rates", () => {
    expect(() => calculateSplit("1.5")).toThrow();
    expect(() => calculateSplit("0")).toThrow();
    expect(() => calculateSplit("100", 10001)).toThrow();
  });
});

describe("payment lifecycle", () => {
  it("allows valid transitions", () => {
    expect(canTransition("created", "pending")).toBe(true);
    expect(canTransition("pending", "confirming")).toBe(true);
    expect(canTransition("confirming", "paid")).toBe(true);
  });

  it("rejects invalid transitions", () => {
    expect(canTransition("created", "paid")).toBe(false);
    expect(() => assertTransition("paid", "pending")).toThrow();
  });

  it("classifies exact, under and over payments", () => {
    expect(classifyPayment("100", "100")).toBe("paid");
    expect(classifyPayment("100", "99")).toBe("underpaid");
    expect(classifyPayment("100", "101")).toBe("overpaid");
  });
});

describe("security primitives", () => {
  it("creates verifiable API keys", () => {
    const key = createApiKey();
    expect(key.secret).not.toBe(key.hash);
    expect(verifyApiKey(key.secret, key.hash)).toBe(true);
    expect(verifyApiKey("wrong-key", key.hash)).toBe(false);
  });

  it("signs and verifies webhook payloads", () => {
    const signature = signWebhook("test-secret", '{"event":"payment.paid"}');
    expect(verifyWebhookSignature("test-secret", '{"event":"payment.paid"}', signature)).toBe(true);
    expect(verifyWebhookSignature("wrong-secret", '{"event":"payment.paid"}', signature)).toBe(false);
  });
});

describe("chain adapter configuration", () => {
  it("fails closed when an adapter is missing", () => {
    expect(() => requireConfiguredAdapter({}, "ethereum")).toThrow(
      "Chain adapter is not configured: ethereum"
    );
  });
});
