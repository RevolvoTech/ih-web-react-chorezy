"use client";
import type { ClaimStatus, ClaimBalance } from "./contracts";

export function ClaimBalancePanel({ status, busy, link, selected, onSelect, onSetup, onClaim }: {
  status: ClaimStatus; busy: boolean; link: string; selected: string;
  onSelect: (id: string) => void; onSetup: () => void; onClaim: (balance: ClaimBalance) => void;
}) {
  return <><p>Closure reference: <strong>{status.reference}</strong></p>
    <p>This access is for your remaining balance. Your Chorezy account remains deleted.</p>
    <p className="deletion-small">Verification expires {new Date(status.expiresAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.</p>
    {status.balances.map(balance => <section key={balance.id}>
      <h3>{new Intl.NumberFormat("en-US", { style: "currency", currency: balance.currency, currencyDisplay: "code" }).format(balance.owedCents / 100)} remaining</h3>
      {balance.paymentId && <p className="deletion-small">Payment reference: {balance.paymentId}</p>}
      {balance.status === "settled" ? <p role="status">Your balance has been sent to your Stripe payout account. Stripe handles delivery to your bank according to your payout settings.</p> : balance.status === "needs_review" ?
        <p className="deletion-notice">Your original payment needs reconciliation. Contact chorezy@revolvo.tech with your closure reference. We will check that payment before arranging another.</p> : balance.claimAvailable ? <>
          <label className="deletion-confirm"><input type="checkbox" checked={selected === balance.id} disabled={busy} onChange={event => onSelect(event.target.checked ? balance.id : "")} />I want to send this balance to my verified Stripe payout account.</label>
          <button className="button button--primary" disabled={busy || selected !== balance.id || status.payoutSetup !== "connected"} onClick={() => onClaim(balance)}>{busy ? "Checking payment…" : balance.paymentId ? "Continue payment" : "Claim this balance"}</button>
        </> : <p>Contact chorezy@revolvo.tech to arrange payment of this balance.</p>}
    </section>)}
    {status.balances.some(balance => balance.claimAvailable) && <>
      <p>Set up your payout details with Stripe first. Keep this tab open while you complete setup in a separate tab.</p>
      <button className="button button--primary" disabled={busy || status.payoutSetup === "needs_review"} onClick={onSetup}>{busy ? "Checking setup…" : "Set up payout details"}</button>
      {link && <a className="button button--primary" href={link} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open Stripe setup</a>}
      {status.payoutSetup === "needs_review" && <p className="deletion-notice">Payout setup needs staff reconciliation. Contact chorezy@revolvo.tech; a replacement account will not be created automatically.</p>}
    </>}
  </>;
}
