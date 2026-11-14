export interface ClaimBalance {
  id: string; currency: string; owedCents: number; revision: number; status: string;
  paymentId: string | null; claimAvailable: boolean;
}
export interface ClaimStatus {
  reference: string; expiresAt: string; payoutSetup: "connected" | "not_started" | "needs_review";
  balances: ClaimBalance[];
}
export function parseClaimStatus(value: unknown): ClaimStatus {
  const fail = () => { throw new Error("Your claim balance could not be confirmed. Refresh its status or contact support."); };
  if (!value || typeof value !== "object") return fail();
  const data = value as ClaimStatus;
  if (typeof data.reference !== "string" || !/^DEL-[a-f\d-]{36}$/.test(data.reference) ||
      typeof data.expiresAt !== "string" || !Number.isFinite(Date.parse(data.expiresAt)) ||
      !["connected", "not_started", "needs_review"].includes(data.payoutSetup) || !Array.isArray(data.balances) || data.balances.length > 10) return fail();
  for (const row of data.balances) if (!row || typeof row.id !== "string" || !/^[a-f\d]{24}$/.test(row.id) ||
    !["USD", "CAD", "EUR", "GBP"].includes(row.currency) || !Number.isSafeInteger(row.owedCents) || row.owedCents < 0 ||
    !Number.isSafeInteger(row.revision) || row.revision < 0 ||
    !["owed", "settled", "needs_review", "claim_payment_pending"].includes(row.status) ||
    typeof row.claimAvailable !== "boolean" || !(row.paymentId === null || typeof row.paymentId === "string" && /^[a-f\d-]{36}$/.test(row.paymentId)) ||
    row.status === "settled" && row.owedCents !== 0) return fail();
  if (new Set(data.balances.map(row => row.id)).size !== data.balances.length) return fail();
  return data;
}
export function claimPayoutLink(value: unknown): string {
  if (typeof value !== "string") throw new Error("The payout setup link could not be confirmed.");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "connect.stripe.com" || url.username || url.password || url.port || !url.pathname.startsWith("/setup/")) {
    throw new Error("The payout setup link could not be confirmed.");
  }
  return url.toString();
}
