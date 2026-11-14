"use client";
import { deletionStatusTitle, type DeletionRequest } from "./contracts";

export function DeletionReceiptPanel({ request, busy, onCancel }: {
  request: DeletionRequest;
  busy: boolean;
  onCancel: () => void;
}) {
  return <div className="deletion-notice" role="status">
    <h3>{deletionStatusTitle(request.status)}</h3>
    <p>Reference: <strong>{request.reference}</strong></p>
    <p>Requested {new Date(request.requestedAt).toLocaleDateString()}.</p>
    <p>{request.message || (request.status === "completed" ? "Your account deletion has been confirmed." : request.status === "cancelled"
      ? "This deletion request was cancelled. Your account has not been deleted by this request." : "Your request has been recorded. Deletion has not been confirmed.")}</p>
    {request.completedAt && <p>Completed {new Date(request.completedAt).toLocaleDateString()}. Restricted backups expire by {new Date(request.backupsExpireBy!).toLocaleDateString()}.</p>}
    {["requested", "in_review", "on_hold"].includes(request.status) &&
      <button className="deletion-link" disabled={busy} onClick={onCancel}>{busy ? "Checking…" : "Cancel deletion request"}</button>}
  </div>;
}
