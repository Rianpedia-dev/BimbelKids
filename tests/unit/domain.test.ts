import { describe, expect, it } from "vitest";
import { canTransitionInvoice } from "@/features/billing/services";
import { evaluateChurnRisk } from "@/features/reports/churn";
import { buildRecurringSlots } from "@/features/scheduling/services";
import { computeHmacSha256, verifyHmacSignature } from "@/lib/crypto";
import { normalizePhoneWa } from "@/lib/formatters";
import { ROLE_MAP } from "@/lib/permissions";

describe("Invoice State Machine", () => {
  it("allows valid forward transitions", () => {
    expect(canTransitionInvoice("draft", "pending")).toBe(true);
    expect(canTransitionInvoice("pending", "paid")).toBe(true);
    expect(canTransitionInvoice("paid", "partially_refunded")).toBe(true);
    expect(canTransitionInvoice("partially_refunded", "refunded")).toBe(true);
  });

  it("blocks invalid backward transitions (out-of-order webhooks)", () => {
    expect(canTransitionInvoice("paid", "pending")).toBe(false);
    expect(canTransitionInvoice("paid", "expired")).toBe(false);
    expect(canTransitionInvoice("void", "paid")).toBe(false);
    expect(canTransitionInvoice("refunded", "paid")).toBe(false);
  });
});

describe("Webhook HMAC Verification", () => {
  it("validates matching signature and rejects tampered payload", () => {
    const secret = "test-secret-key-123456";
    const body = JSON.stringify({ event_id: "evt_1", status: "settled" });
    const sig = computeHmacSha256(body, secret);
    expect(verifyHmacSignature(body, sig, secret)).toBe(true);
    expect(verifyHmacSignature(body, `sha256=${sig}`, secret)).toBe(true);
    expect(verifyHmacSignature(body + " ", sig, secret)).toBe(false);
    expect(verifyHmacSignature(body, null, secret)).toBe(false);
  });
});

describe("Recurring Session Generator", () => {
  it("skips holiday dates accurately", () => {
    const holidayDates = new Set(["2026-12-25", "2027-01-01"]);
    const { slots, skipped } = buildRecurringSlots({
      startDate: "2026-12-22",
      weeks: 2,
      daysOfWeek: [2, 5], // Selasa & Jumat
      startTime: "16:00",
      durationMinutes: 90,
      holidayDates,
    });
    expect(skipped).toEqual(["2026-12-25", "2027-01-01"]);
    expect(slots.length).toBe(2);
    expect(slots.map((s) => s.date)).toEqual(["2026-12-22", "2026-12-29"]);
  });
});

describe("RBAC Matrix Guarantees", () => {
  it("forbids tutor from billing, credit notes, and student PII", () => {
    expect(ROLE_MAP.tutor.authorize({ billing: ["read"] }).success).toBe(false);
    expect(ROLE_MAP.tutor.authorize({ creditNote: ["approve"] }).success).toBe(false);
    expect(ROLE_MAP.tutor.authorize({ student: ["read_pii"] }).success).toBe(false);
  });

  it("allows only owner to approve credit notes and void invoices", () => {
    expect(ROLE_MAP.admin_branch.authorize({ creditNote: ["approve"] }).success).toBe(false);
    expect(ROLE_MAP.admin_branch.authorize({ billing: ["void"] }).success).toBe(false);
    expect(ROLE_MAP.owner.authorize({ creditNote: ["approve"] }).success).toBe(true);
    expect(ROLE_MAP.owner.authorize({ billing: ["void"] }).success).toBe(true);
  });
});

describe("Churn Risk & Phone Normalization", () => {
  it("flags high churn risk accurately", () => {
    const risk = evaluateChurnRisk({
      attendance30dPct: 55,
      consecutiveAbsences: 2,
      remainingSessions: 1,
      daysUntilExpiry: 4,
      hasRenewalInvoice: false,
      overdueDays: 10,
    });
    expect(risk.level).toBe("high");
    expect(risk.reasons.length).toBeGreaterThanOrEqual(3);
  });

  it("normalizes Indonesian WhatsApp numbers to E.164", () => {
    expect(normalizePhoneWa("0812-3456-7890")).toBe("+6281234567890");
    expect(normalizePhoneWa("6281234567890")).toBe("+6281234567890");
    expect(normalizePhoneWa("+6281234567890")).toBe("+6281234567890");
  });
});
