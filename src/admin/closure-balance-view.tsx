"use client";
import { AdminButton, Empty, Metrics, Notice, Panel, Status, time } from "./ui";
import { closureMoney, type ClosureBalance, type ClosureBalances, type ClosureLifecycle } from "./closure-balance-contracts";

export function ClosureBalanceResults({ data, onReview }: { data: ClosureBalances; onReview?: (row: ClosureBalance) => void }) {
  return <>
    {data.totals.length > 0 && <div className="admin-panel-body">{data.totals.map(total => <section key={total.currency} aria-label={`${total.currency} balance totals`}>
      <h3>{total.currency} · {total.accounts} {total.accounts === 1 ? "account" : "accounts"}</h3>
      <Metrics variant="money" values={[
        { label: "Owed after deletion", value: closureMoney(total.closedOwedCents, total.currency) },
        { label: "Awaiting account closure", value: closureMoney(total.pendingClosureCents, total.currency) },
        { label: "Transfers in progress", value: closureMoney(total.inFlightCents, total.currency) },
        { label: "Pending funds", value: closureMoney(total.pendingCents, total.currency) },
        { label: "Needs reconciliation", value: closureMoney(total.underReviewCents, total.currency) },
      ]} />
    </section>)}</div>}
    {!data.items.length ? <Empty>No outstanding balances matched these filters.</Empty> :
      <div className="admin-table-wrap" role="region" aria-label="Account closure balances" tabIndex={0}>
        <table><caption>Balances checked {time(data.checkedAt)}. Totals cover all matching records across every page.</caption>
          <thead><tr><th scope="col">Account and reference</th><th scope="col">Amount owed</th><th scope="col">Closure</th><th scope="col">Payment status</th><th scope="col">Reconciled</th></tr></thead>
          <tbody>{data.items.map(item => <tr key={item.id}>
            <td><strong>{item.email}</strong><br />{item.reference}<br />{item.kind === "helper_earnings" ? "Helper earnings" : "Unused wallet balance"}
              {!item.contactVerified && <><br /><span>Contact verification required</span></>}</td>
            <td><strong>{closureMoney(item.owedCents, item.currency)}</strong>
              {item.inFlightCents > 0 && <><br />Includes {closureMoney(item.inFlightCents, item.currency)} in progress</>}
              {item.pendingCents > 0 && <><br />Pending: {closureMoney(item.pendingCents, item.currency)}</>}
              {item.underReviewCents > 0 && <><br />Under review: {closureMoney(item.underReviewCents, item.currency)}</>}</td>
            <td><Status>{item.lifecycle === "closed" ? "account_deleted" : item.lifecycle}</Status></td>
            <td><Status>{item.status}</Status>{item.reviewCode && <><br />Staff reconciliation required</>}
              {item.sentToPayoutCents > 0 && <><br />{closureMoney(item.sentToPayoutCents, item.currency)} sent to Stripe payout account</>}
              {onReview && (item.claimPaymentId || item.claimAccountReview) && <><br /><AdminButton variant="secondary" onClick={() => onReview(item)}>Review claim</AdminButton></>}</td>
            <td>{time(item.reconciledAt)}</td>
          </tr>)}</tbody>
        </table>
      </div>}
  </>;
}

interface ClosureBalancesViewProps {
  data: ClosureBalances | null; loading: boolean; error: string | null;
  emailInput: string; lifecycle: ClosureLifecycle; hasPrevious: boolean;
  onRefresh: () => void; onApply: () => void; onFirst: () => void; onNext: () => void;
  onEmailChange: (value: string) => void; onLifecycleChange: (value: ClosureLifecycle) => void;
  onReview?: (row: ClosureBalance) => void;
  view?: "outstanding" | "all"; onViewChange?: (value: "outstanding" | "all") => void;
}
export function ClosureBalancesView({ data, loading, error, emailInput, lifecycle, hasPrevious,
  onRefresh, onApply, onFirst, onNext, onEmailChange, onLifecycleChange, onReview, view = "outstanding", onViewChange }: ClosureBalancesViewProps) {
  return <Panel title="Money owed after account closure" aside={<AdminButton variant="secondary" disabled={loading} onClick={onRefresh}>Refresh balances</AdminButton>}>
    <div className="admin-panel-body">
      <p>Unpaid balances remain payable to their owners. Contact for claims: chorezy@revolvo.tech. Verify ownership securely before arranging settlement.</p>
      <p>Transfers in progress are included in the amount owed until confirmed. Pending and review amounts can overlap and must not be added to that amount. A transfer to a Stripe payout account does not confirm bank delivery.</p>
      {data && !error && (!data.automationEnabled || !data.automaticTransferEnabled) && <Notice>Automatic settlement is currently disabled. The ledger remains available for reconciliation.</Notice>}
      <form className="admin-form" onSubmit={event => { event.preventDefault(); onApply(); }}>
        <label>Account email<input type="email" autoComplete="off" maxLength={254} value={emailInput} disabled={loading} onChange={event => onEmailChange(event.target.value)} aria-describedby="closure-email-help" /></label>
        <p id="closure-email-help">Enter the full email address, or leave blank to see all accounts.</p>
        <label>Account closure<select value={lifecycle} disabled={loading} onChange={event => onLifecycleChange(event.target.value as ClosureLifecycle)}>
          <option value="all">All outstanding balances</option><option value="closed">Account deleted</option><option value="pending_closure">Awaiting deletion</option><option value="cancelled">Deletion cancelled</option>
        </select></label>
        {onViewChange && <label>Balances to show<select value={view} disabled={loading} onChange={event => onViewChange(event.target.value as "outstanding" | "all")}>
          <option value="outstanding">Outstanding balances</option><option value="all">All balances, including settled</option>
        </select></label>}
        <div className="admin-actions"><AdminButton type="submit" variant="secondary" disabled={loading}>Apply balance filters</AdminButton></div>
      </form>
    </div>
    {error ? <Notice error>{error}</Notice> : loading ? <p className="admin-empty" role="status">Loading balances…</p> : data ? <ClosureBalanceResults data={data} onReview={onReview} /> : <Empty>Balance data has not been confirmed.</Empty>}
    <div className="admin-panel-body admin-actions">
      <AdminButton variant="secondary" disabled={!hasPrevious || loading} onClick={onFirst}>First balance page</AdminButton>
      <AdminButton variant="secondary" disabled={!data?.nextCursor || loading || !!error} onClick={onNext}>Next balance page</AdminButton>
    </div>
  </Panel>;
}
