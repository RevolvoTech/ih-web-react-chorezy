export type DeletionRequest = {
  reference: string;
  status: "requested" | "in_review" | "on_hold" | "deleting" | "needs_reconciliation" | "completed" | "cancelled";
  requestedAt: string;
  updatedAt: string;
  message: string;
  deletionCompleted: boolean;
  completedAt?: string;
  backupsExpireBy?: string;
};
export type DeletionCase = DeletionRequest & {
  id: string;
  revision: number;
  legacyTicketId: string | null;
  account: { email: string; fullName: string; role: string } | null;
};

export function parseDeletionResponse(payload: unknown): DeletionRequest | null {
  const data = (payload as { success?: boolean; data?: { contract?: string; request?: unknown } })?.data;
  if ((payload as { success?: boolean })?.success !== true || data?.contract !== "account_deletion_v1" ||
      !("request" in data)) throw new Error("The deletion-request response could not be confirmed.");
  if (data.request === null) return null;
  const row = data.request as DeletionRequest;
  if (!row || typeof row.reference !== "string" || !/^DEL-[a-f0-9-]{36}$/.test(row.reference) ||
      !["requested", "in_review", "on_hold", "deleting", "needs_reconciliation", "completed", "cancelled"].includes(row.status) || row.deletionCompleted !== (row.status === "completed") ||
      typeof row.message !== "string" || !Number.isFinite(Date.parse(row.requestedAt)) ||
      !Number.isFinite(Date.parse(row.updatedAt))) throw new Error("The deletion-request status could not be confirmed.");
  if (row.status === "completed" && (!row.completedAt || !row.backupsExpireBy ||
      !Number.isFinite(Date.parse(row.completedAt)) || !Number.isFinite(Date.parse(row.backupsExpireBy)) ||
      Date.parse(row.backupsExpireBy) < Date.parse(row.completedAt))) throw new Error("The deletion-completion receipt could not be confirmed.");
  return row;
}

export function deletionStatusTitle(status: DeletionRequest["status"]) {
  return { requested: "Request received", in_review: "Under review", on_hold: "On hold", deleting: "Deleting your account",
    needs_reconciliation: "Deletion needs review", completed: "Account deleted", cancelled: "Deletion cancelled" }[status];
}

export function privacyApiBase(value: string) {
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))) {
    throw new Error("Account verification is not configured correctly.");
  }
  if (!["/", "", "/api/v1", "/api/v1/"].includes(url.pathname)) throw new Error("Invalid account API path.");
  return `${url.origin}/api/v1/account-deletion`;
}
