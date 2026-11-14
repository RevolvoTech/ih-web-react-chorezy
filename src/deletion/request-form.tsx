"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { parseDeletionResponse, privacyApiBase, type DeletionRequest } from "./contracts";
import { PrivacyChallenge } from "./turnstile";
import { DeletionReceiptPanel } from "./receipt-panel";

const roles = ["Chore poster", "Adult helper", "Young helper", "Guardian", "Business"];
export function DeletionRequestForm() {
  const [phase, setPhase] = useState<"signIn" | "code" | "account">("signIn");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(roles[0]);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState("");
  const [token, setToken] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [reset, setReset] = useState(0);
  const [request, setRequest] = useState<DeletionRequest | null>(null);
  const [checked, setChecked] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const generation = useRef({ value: 0 });
  const live = useRef(true);
  useEffect(() => { live.current = true; const epoch = generation.current; return () => { live.current = false; epoch.value++; }; }, []);
  function signOut() {
    generation.current.value++;
    setToken(""); setPassword(""); setCode(""); setChallenge(""); setRequest(null);
    setChecked(false); setConfirmed(false); setPhase("signIn"); setError("");
  }
  async function send(path: string, method: string, body?: object, bearer?: string) {
    const endpoint = privacyApiBase(process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.chorezy.com");
    const response = await fetch(`${endpoint}${path}`, { method, cache: "no-store", credentials: "omit",
      redirect: "error", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(20000),
      headers: { "Content-Type": "application/json", ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.success !== true) {
      if (response.status === 401 && bearer) signOut();
      throw new Error(data?.message || "Your request was not confirmed. Please check its status and try again.");
    }
    return data;
  }
  async function run(work: (current: () => boolean) => Promise<void>) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError("");
    const epoch = generation.current.value;
    const current = () => live.current && epoch === generation.current.value;
    try { await work(current); }
    catch (failure) { if (current()) setError(failure instanceof Error ? failure.message : "This request could not be confirmed."); }
    finally { pending.current = false; if (live.current) setBusy(false); }
  }
  async function verify(event: FormEvent) {
    event.preventDefault();
    await run(async current => {
      try {
        if (phase === "signIn") {
          const result = await send("/access/request", "POST", { email: email.trim(), role, password, captchaToken: captcha });
          if (!current()) return;
          if (typeof result.data?.challengeId !== "string") throw new Error("The verification email request could not be confirmed.");
          setChallenge(result.data.challengeId); setPassword(""); setPhase("code");
        } else {
          const result = await send("/access/confirm", "POST", { challengeId: challenge, code, captchaToken: captcha });
          if (!current()) return;
          if (typeof result.data?.token !== "string") throw new Error("Account verification could not be confirmed.");
          const verified = result.data.token;
          setToken(verified); setCode(""); setPhase("account");
          const status = await send("/", "GET", undefined, verified);
          if (current()) { setRequest(parseDeletionResponse(status)); setChecked(true); }
        }
      } finally { if (current()) { setCaptcha(""); setReset(value => value + 1); } }
    });
  }
  function refresh() { void run(async current => {
    const status = await send("/", "GET", undefined, token);
    if (current()) { setRequest(parseDeletionResponse(status)); setChecked(true); setConfirmed(false); }
  }); }
  function submit() { void run(async current => {
    if (!checked || !confirmed || request && request.status !== "cancelled") return;
    const response = await send("/", "POST", { confirmDeletion: true, source: "web" }, token);
    const receipt = parseDeletionResponse(response);
    if (!receipt) throw new Error("The deletion request receipt was not returned. Check status before trying again.");
    if (current()) { setRequest(receipt); setConfirmed(false); }
  }); }
  function cancel() { void run(async current => {
    if (!request || !["requested", "in_review", "on_hold"].includes(request.status)) return;
    const response = await send("/cancel", "POST", { reference: request.reference }, token);
    const receipt = parseDeletionResponse(response);
    if (!receipt || receipt.reference !== request.reference || receipt.status !== "cancelled") throw new Error("Cancellation has not been confirmed. Refresh your request status.");
    if (current()) { setRequest(receipt); setConfirmed(false); }
  }); }
  return <section className="deletion-card" aria-labelledby="deletion-form-title" aria-busy={busy}>
    <h2 id="deletion-form-title">{phase === "account" ? "Your deletion request" : "Verify your account"}</h2>
    {error && <p className="deletion-notice deletion-notice--error" role="alert">{error}</p>}
    {phase !== "account" ? <form onSubmit={verify}>
      {phase === "signIn" ? <>
        <p>Use the email, role and password for your Chorezy app account. We’ll send a code to its email address.</p>
        <label>Email address<input type="email" autoComplete="username" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} disabled={busy} /></label>
        <label>Account role<select value={role} onChange={e => setRole(e.target.value)} disabled={busy}>{roles.map(value => <option key={value}>{value}</option>)}</select></label>
        <label>Password<input type="password" autoComplete="current-password" required maxLength={200} value={password} onChange={e => setPassword(e.target.value)} disabled={busy} /></label>
      </> : <><p>Enter the six-digit code sent to your account email. This verifies ownership; it does not request deletion yet.</p>
        <label>Email code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} disabled={busy} /></label></>}
      <PrivacyChallenge onToken={setCaptcha} resetKey={reset} />
      <button className="button button--primary" disabled={busy || !captcha} type="submit">{busy ? "Verifying…" : phase === "signIn" ? "Send verification code" : "Verify email code"}</button>
      {phase === "code" && <button className="deletion-link" type="button" disabled={busy} onClick={signOut}>Start again</button>}
    </form> : <>
      {request ? <DeletionReceiptPanel request={request} busy={busy} onCancel={cancel} /> : checked ? <>
        <p>You are requesting deletion of your account and associated personal data. Active work, balances, disputes and records that must be retained need to be handled safely.</p>
        <label className="deletion-confirm"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} />I want to request deletion of this Chorezy account and its associated personal data.</label>
        <button className="button deletion-danger" disabled={busy || !confirmed} onClick={submit}>{busy ? "Submitting…" : "Request deletion"}</button>
      </> : <p role="status">Check your request status before submitting.</p>}
      {request?.status === "cancelled" && <>
        <label className="deletion-confirm"><input type="checkbox" checked={confirmed} disabled={busy} onChange={event => setConfirmed(event.target.checked)} />I want to start a new deletion request for this account.</label>
        <button className="button deletion-danger" disabled={busy || !confirmed} onClick={submit}>{busy ? "Submitting…" : "Request deletion again"}</button>
      </>}
      <button className="deletion-link" disabled={busy} onClick={refresh}>{busy ? "Checking…" : "Refresh status"}</button>
      <button className="deletion-link" disabled={busy} onClick={signOut}>Clear this session</button>
    </>}
    <p className="deletion-small">Verification stays in this tab. No password or access token is saved in browser storage.</p>
  </section>;
}
