"use client";
import { useCallback, useState } from "react";
import { useAdmin } from "./auth";
import { useRemote } from "./hooks";
import { canAct, useWorkspace } from "./workspace-state";
import { AdminButton, Empty, Fact, Notice, Panel, Status, time } from "./ui";
import type { DeletionCase } from "../deletion/contracts";
import { ClosureBalancesPanel } from "./closure-balances";

export function DeletionsPage() {
  const { api } = useAdmin();
  const { authority } = useWorkspace();
  const [cursor, setCursor] = useState("");
  const [selected, setSelected] = useState<DeletionCase | null>(null);
  const [status, setStatus] = useState<"in_review" | "on_hold">("in_review");
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(() => api.deletionRequests(cursor), [api, cursor]);
  const result = useRemote(load, `account-deletions:${cursor}`);
  const allowed = canAct(authority, "support.write", true);
  const editable = !!selected && ["requested", "in_review", "on_hold"].includes(selected.status);
  function select(item: DeletionCase) { setSelected(item); setMessage(item.message); setReason(""); setStatus(item.status === "on_hold" ? "on_hold" : "in_review"); setError(""); }
  async function save() {
    if (!selected || busy || !allowed || !editable) return;
    setBusy(true); setError("");
    try {
      await api.reviewDeletionRequest(selected.id, { status, publicMessage: message, reason, expectedRevision: selected.revision });
      setSelected(null); setReason(""); setMessage(""); result.refresh();
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The request update was not confirmed."); }
    finally { setBusy(false); }
  }
  return <><header className="admin-page-heading"><div><h1>Account deletion requests</h1><p>Review dedicated app and website requests. Status updates do not erase account data.</p></div>
    <AdminButton variant="secondary" disabled={result.loading || busy} onClick={() => { setSelected(null); result.refresh(); }}>Refresh</AdminButton></header>
    <Notice>The cleanup worker confirms completed deletion. Staff can review or hold a pending request; this queue cannot mark an account deleted.</Notice>
    {result.error && <Notice error>{result.error}</Notice>}
    <Panel title="Requests">
      {result.loading ? <p className="admin-empty" role="status">Loading requests…</p> : !result.data ? <Empty>The request list has not been confirmed. Refresh to try again.</Empty> : !result.data.items.length ? <Empty>No deletion requests returned.</Empty> :
        <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Reference</th><th>Account</th><th>Requested</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{result.data.items.map(item => <tr key={item.id}><td>{item.reference}</td><td>{item.account?.email || "Account unavailable"}<br />{item.account?.role}</td><td>{time(item.requestedAt)}</td><td><Status>{item.status}</Status></td>
            <td><AdminButton variant="secondary" disabled={busy || result.loading || !!result.error} onClick={() => select(item)}>Review</AdminButton></td></tr>)}</tbody></table></div>}
      <div className="admin-actions"><AdminButton variant="secondary" disabled={!cursor || busy} onClick={() => { setSelected(null); setCursor(""); }}>First page</AdminButton>
        <AdminButton variant="secondary" disabled={!result.data?.nextCursor || result.loading || busy || !!result.error} onClick={() => { setSelected(null); setCursor(result.data!.nextCursor!); }}>Next page</AdminButton></div>
    </Panel>
    {selected && <Panel title="Review request" variant="padded"><dl className="admin-facts"><Fact label="Reference">{selected.reference}</Fact><Fact label="Account">{selected.account?.email}</Fact><Fact label="Requested">{time(selected.requestedAt)}</Fact></dl>
      {!allowed && <Notice>Current support.write permission and a verified staff session are required to update a request.</Notice>}
      {!editable && <Notice>This request is read-only because cleanup has started or the request has ended.</Notice>}
      {error && <Notice error>{error}</Notice>}
      <form onSubmit={event => { event.preventDefault(); void save(); }} className="admin-form">
        <label>Status<select value={status} disabled={busy || !allowed || !editable} onChange={event => setStatus(event.target.value as typeof status)}><option value="in_review">Under review</option><option value="on_hold">On hold</option></select></label>
        <label>Update visible to the account holder<textarea value={message} minLength={5} maxLength={1000} required disabled={busy || !allowed || !editable} onChange={event => setMessage(event.target.value)} /></label>
        <label>Internal reason<textarea value={reason} minLength={5} maxLength={1000} required disabled={busy || !allowed || !editable} onChange={event => setReason(event.target.value)} /></label>
        <div className="admin-actions"><AdminButton type="submit" disabled={busy || !allowed || !editable || !!result.error}>{busy ? "Saving…" : "Save status update"}</AdminButton><AdminButton variant="secondary" disabled={busy} onClick={() => setSelected(null)}>Close</AdminButton></div>
      </form>
    </Panel>}
    {canAct(authority, "finance.read") ? <ClosureBalancesPanel /> : <Notice>Staff finance.read permission is required to view outstanding closure balances.</Notice>}
  </>;
}
