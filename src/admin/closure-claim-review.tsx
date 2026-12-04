"use client";
import type { ClosureBalance } from "./closure-balance-contracts";
import { closureMoney } from "./closure-balance-contracts";
import { AdminButton, Fact, Notice, Panel } from "./ui";
export function ClosureClaimReview({review, allowed, busy, candidate, message, onCandidate, onAccount, onPayment, onClose}: {
  review: ClosureBalance; allowed: boolean; busy: boolean; candidate: string; message: string;
  onCandidate: (value:string)=>void; onAccount: ()=>void; onPayment: ()=>void; onClose: ()=>void;
}) {
  return <Panel title="Reconcile original claim" variant="padded"><dl className="admin-facts"><Fact label="Reference">{review.reference}</Fact>
      <Fact label="Contact">{review.email}</Fact><Fact label="Amount owed">{closureMoney(review.owedCents, review.currency)}</Fact></dl>
      <Notice>These actions verify existing Stripe records. They do not initiate a new payment or create a replacement payout account.</Notice>
      {!allowed && <Notice>Current finance.read and operations.retry permissions with a verified staff session are required.</Notice>}
      {message && <Notice error>{message}</Notice>}
      {review.claimAccountReview && <form className="admin-form" onSubmit={event => { event.preventDefault(); onAccount(); }}>
        <label>Original Stripe connected account ID<input required pattern="acct_[A-Za-z0-9_]+" maxLength={110} value={candidate} disabled={!allowed || busy} onChange={event => onCandidate(event.target.value)} aria-describedby="claim-account-help" /></label>
        <p id="claim-account-help">Find the account from the original setup attempt in Stripe. Its stored claim metadata must match this closure.</p>
        <AdminButton type="submit" disabled={!allowed || busy}>Verify original payout account</AdminButton>
      </form>}
      <div className="admin-actions">{review.claimPaymentId && <AdminButton disabled={!allowed || busy} onClick={() => onPayment()}>{busy ? "Checking…" : "Check original transfer"}</AdminButton>}
        <AdminButton variant="secondary" disabled={busy} onClick={onClose}>Close claim review</AdminButton></div>
    </Panel>;
}
