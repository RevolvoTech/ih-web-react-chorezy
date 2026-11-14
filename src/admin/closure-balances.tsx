"use client";
import { useCallback, useState } from "react";
import { useAdmin } from "./auth";
import { useRemote } from "./hooks";
import { type ClosureBalance, type ClosureLifecycle } from "./closure-balance-contracts";
import { ClosureBalancesView } from "./closure-balance-view";
import { canAct, useWorkspace } from "./workspace-state";
import { ClosureClaimReview } from "./closure-claim-review";

export function ClosureBalancesPanel() {
  const { api } = useAdmin();
  const { authority } = useWorkspace();
  const [review, setReview] = useState<ClosureBalance | null>(null);
  const [candidate, setCandidate] = useState("");
  const [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const [cursor, setCursor] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [filters, setFilters] = useState<{ email: string; lifecycle: ClosureLifecycle; view: "outstanding" | "all" }>({ email: "", lifecycle: "all", view: "outstanding" });
  const [lifecycle, setLifecycle] = useState<ClosureLifecycle>("all");
  const [view, setView] = useState<"outstanding" | "all">("outstanding");
  const load = useCallback(() => api.closureBalances({ ...filters, cursor }), [api, filters, cursor]);
  const result = useRemote(load, `closure-balances:${JSON.stringify(filters)}:${cursor}`);
  const allowed = canAct(authority, "finance.read") && canAct(authority, "operations.retry", true);
  async function reconcile(action: "payment" | "account") {
    if (!review || !allowed || busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await api.reconcileClosureClaim(review.id, action, candidate);
      if (response.reconciled !== true && response.status !== "transferred") throw new Error("The original provider record is still unconfirmed. The balance remains owed.");
      setReview(null); setCandidate(""); result.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Reconciliation was not confirmed."); }
    finally { setBusy(false); }
  }
  return <><ClosureBalancesView data={result.data} loading={result.loading || busy} error={result.error}
    emailInput={emailInput} lifecycle={lifecycle} view={view} onViewChange={setView} hasPrevious={!!cursor}
    onEmailChange={setEmailInput} onLifecycleChange={setLifecycle} onRefresh={result.refresh}
    onApply={() => { setReview(null); setCursor(""); setFilters({ email: emailInput.trim().toLowerCase(), lifecycle, view }); }}
    onFirst={() => { setReview(null); setCursor(""); }} onNext={() => { setReview(null); if (result.data?.nextCursor) setCursor(result.data.nextCursor); }}
    onReview={allowed && !result.loading && !result.error && !busy ? row => { setReview(row); setCandidate(""); setMessage(""); } : undefined} />
    {review && <ClosureClaimReview review={review} allowed={allowed} busy={busy} candidate={candidate} message={message}
      onCandidate={setCandidate} onAccount={() => void reconcile("account")} onPayment={() => void reconcile("payment")} onClose={() => setReview(null)} />}
  </>;
}
