export type ClosureLifecycle = "all" | "closed" | "pending_closure" | "cancelled";
export interface ClosureBalance {
  id: string; accountId: string; reference: string; email: string; contactVerified: boolean;
  kind: "helper_earnings" | "poster_wallet"; currency: string;
  lifecycle: Exclude<ClosureLifecycle, "all">;
  status: "owed" | "awaiting_payout_details" | "automatic_transfer_pending" | "claim_payment_pending" | "needs_review" | "settled";
  claimPaymentId?: string | null; claimAccountReview?: boolean;
  owedCents: number; availableCents: number; inFlightCents: number; pendingCents: number;
  underReviewCents: number; sentToPayoutCents: number;
  reconciledAt: string; closedAt: string | null; reviewCode: string | null;
}
export interface ClosureBalances {
  items: ClosureBalance[]; nextCursor: string | null; pageSize: number; checkedAt: string;
  automationEnabled: boolean; automaticTransferEnabled: boolean;
  totals: Array<{ currency: string; closedOwedCents: number; pendingClosureCents: number;
    inFlightCents: number; pendingCents: number; underReviewCents: number; accounts: number }>;
}
export function parseClosureBalances(value: unknown): ClosureBalances {
  const fail = () => { throw new Error("Outstanding balances could not be confirmed. Refresh to try again."); };
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail();
  const data = value as ClosureBalances;
  const amount = (item: unknown) => Number.isSafeInteger(item) && Number(item) >= 0;
  const date = (item: unknown) => typeof item === "string" && Number.isFinite(Date.parse(item));
  const currency = (item: unknown) => typeof item === "string" && ["USD", "CAD", "EUR", "GBP"].includes(item);
  if (!Array.isArray(data.items) || !Array.isArray(data.totals) || data.items.length > 100 ||
      !Number.isInteger(data.pageSize) || data.pageSize < 1 || data.pageSize > 100 ||
      !(data.nextCursor === null || typeof data.nextCursor === "string") || !date(data.checkedAt) ||
      typeof data.automationEnabled !== "boolean" || typeof data.automaticTransferEnabled !== "boolean") return fail();
  for (const item of data.items) {
    if (!item || typeof item !== "object" || !/^[a-f\d]{24}$/i.test(item.id) || !/^[a-f\d]{24}$/i.test(item.accountId) ||
        !/^DEL-[a-f\d-]{36}$/.test(item.reference) || typeof item.email !== "string" || !item.email.includes("@") ||
        typeof item.contactVerified !== "boolean" || !currency(item.currency) ||
        !["helper_earnings", "poster_wallet"].includes(item.kind) || !["closed", "pending_closure", "cancelled"].includes(item.lifecycle) ||
        !["owed", "awaiting_payout_details", "automatic_transfer_pending", "claim_payment_pending", "needs_review", "settled"].includes(item.status) ||
        !(item.claimPaymentId === undefined || item.claimPaymentId === null || typeof item.claimPaymentId === "string" && /^[a-f\d-]{36}$/.test(item.claimPaymentId)) ||
        !(item.claimAccountReview === undefined || typeof item.claimAccountReview === "boolean") ||
        ![item.owedCents, item.availableCents, item.inFlightCents, item.pendingCents, item.underReviewCents, item.sentToPayoutCents].every(amount) ||
        item.owedCents !== item.availableCents + item.inFlightCents || !date(item.reconciledAt) ||
        !(item.closedAt === null || date(item.closedAt)) || item.lifecycle === "closed" && !date(item.closedAt) ||
        !(item.reviewCode === null || typeof item.reviewCode === "string")) return fail();
  }
  if (new Set(data.items.map(item => item.id)).size !== data.items.length ||
      new Set(data.totals.map(item => item.currency)).size !== data.totals.length) return fail();
  for (const total of data.totals) if (!currency(total.currency) ||
    ![total.closedOwedCents, total.pendingClosureCents, total.inFlightCents, total.pendingCents, total.underReviewCents, total.accounts].every(amount)) return fail();
  return data;
}
export function closureMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay: "code" }).format(cents / 100);
}
