export function evaluateChurnRisk(input: {
  attendance30dPct: number;
  consecutiveAbsences: number;
  remainingSessions: number;
  daysUntilExpiry: number;
  hasRenewalInvoice: boolean;
  overdueDays: number;
}): { level: "low" | "medium" | "high"; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  if (input.consecutiveAbsences >= 2) {
    reasons.push(`${input.consecutiveAbsences}× alpha berturut-turut`);
    score += 2;
  }
  if (input.attendance30dPct < 65) {
    reasons.push(`Kehadiran 30 hari rendah (${input.attendance30dPct}%)`);
    score += 2;
  }
  if (input.overdueDays > 7) {
    reasons.push(`Tunggakan invoice > 7 hari (${input.overdueDays}h)`);
    score += 2;
  }
  if (input.remainingSessions <= 1 && !input.hasRenewalInvoice) {
    reasons.push("Kuota tersisa ≤ 1 sesi tanpa renewal");
    score += 1;
  }
  if (input.daysUntilExpiry < 7 && !input.hasRenewalInvoice) {
    reasons.push("Masa aktif < 7 hari tanpa renewal");
    score += 1;
  }

  return {
    level: score >= 3 ? "high" : score >= 1 ? "medium" : "low",
    reasons,
  };
}
