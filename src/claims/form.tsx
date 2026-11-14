"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { privacyApiBase } from "../deletion/contracts";
import { PrivacyChallenge } from "../deletion/turnstile";
import { claimPayoutLink, parseClaimStatus, type ClaimStatus, type ClaimBalance } from "./contracts";
import { ClaimBalancePanel } from "./balance-panel";

export function ClaimForm() {
  const [phase, setPhase] = useState<"email" | "code" | "claim">("email");
  const [email, setEmail] = useState(""), [reference, setReference] = useState(""), [code, setCode] = useState("");
  const [challengeId, setChallengeId] = useState(""), [token, setToken] = useState("");
  const [captcha, setCaptcha] = useState(""), [reset, setReset] = useState(0);
  const [status, setStatus] = useState<ClaimStatus | null>(null), [link, setLink] = useState("");
  const [selected, setSelected] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const pending = useRef(false), epoch = useRef({ value: 0 }), mounted = useRef(true);
  useEffect(() => { mounted.current = true; const generation = epoch.current; return () => { mounted.current = false; generation.value++; }; }, []);
  function clear() { epoch.current.value++; setPhase("email"); setToken(""); setStatus(null); setCode(""); setChallengeId(""); setLink(""); setSelected(""); }
  async function send(path: string, body?: object, bearer = token) {
    const base = privacyApiBase(process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.chorezy.com").replace(/\/account-deletion$/, "/account-claims");
    const response = await fetch(`${base}${path}`, { method: body ? "POST" : "GET", cache: "no-store", credentials: "omit",
      redirect: "error", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(25000),
      headers: { "Content-Type": "application/json", ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}) });
    const envelope = await response.json().catch(() => null);
    if (!response.ok || envelope?.success !== true) {
      if (response.status === 401 && bearer) { clear(); if (mounted.current) setError("Your claim session expired. Verify your claim email again."); }
      throw new Error(envelope?.message || "This claim action was not confirmed. Refresh before trying again.");
    }
    return envelope.data;
  }
  async function run(work: (current: () => boolean) => Promise<void>) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError(""); const generation = epoch.current.value;
    const current = () => mounted.current && epoch.current.value === generation;
    try { await work(current); }
    catch (failure) { if (current()) setError(failure instanceof Error ? failure.message : "This claim action was not confirmed."); }
    finally { pending.current = false; if (mounted.current) setBusy(false); }
  }
  async function verify(event: FormEvent) {
    event.preventDefault();
    await run(async current => {
      try {
        if (phase === "email") {
          const result = await send("/access/request", { reference: reference.trim(), email: email.trim(), captchaToken: captcha }, "");
          if (typeof result?.challengeId !== "string") throw new Error("The claim verification request was not confirmed.");
          if (current()) { setChallengeId(result.challengeId); setPhase("code"); }
        } else {
          const result = await send("/access/confirm", { challengeId, code, captchaToken: captcha }, "");
          if (result?.purpose !== "closed_balance_claim_only" || typeof result.token !== "string") throw new Error("Claim verification was not confirmed.");
          const confirmed = parseClaimStatus(await send("/", undefined, result.token));
          if (confirmed.reference !== reference.trim()) throw new Error("The returned claim reference did not match. Verify your claim again.");
          if (current()) { setToken(result.token); setStatus(confirmed); setCode(""); setPhase("claim"); }
        }
      } finally { if (current()) { setCaptcha(""); setReset(value => value + 1); } }
    });
  }
  function refresh() { void run(async current => { const result = parseClaimStatus(await send("/")); if (current()) { setStatus(result); setSelected(""); } }); }
  function setup() { void run(async current => { const result = await send("/payout-setup", {}); if (current()) setLink(claimPayoutLink(result?.url)); }); }
  function pay(balance: ClaimBalance) { void run(async current => {
    if (selected !== balance.id) return;
    const result = await send("/payment", { balanceId: balance.id, expectedRevision: balance.revision, confirm: true });
    if (!result || !["transferred", "needs_review", "payout_setup_required"].includes(result.status)) throw new Error("Payment has not been confirmed. Refresh its status before trying again.");
    const updated = parseClaimStatus(await send("/"));
    if (current()) { setStatus(updated); setSelected(""); if (result.status === "payout_setup_required") setError("Finish Stripe payout setup, then continue your original payment."); }
  }); }
  function end() { void run(async () => { try { await send("/access/end", {}); } finally { clear(); } }); }
  return <section className="deletion-card" aria-labelledby="claim-form-title" aria-busy={busy}>
    <h2 id="claim-form-title">{phase === "claim" ? "Your remaining balance" : "Verify your claim email"}</h2>
    {error && <p className="deletion-notice deletion-notice--error" role="alert">{error}</p>}
    {phase !== "claim" ? <form onSubmit={verify}>
      {phase === "email" ? <><p>Use the closure reference and email from your account-deletion receipt.</p>
        <label>Closure reference<input required autoComplete="off" maxLength={40} value={reference} onChange={event => setReference(event.target.value)} disabled={busy} /></label>
        <label>Account email<input required type="email" autoComplete="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} disabled={busy} /></label>
      </> : <><p>If these details match an outstanding claim, a code will arrive at its verified email. Enter it here within 10 minutes. Never share it with anyone, including support.</p>
        <label>Email code<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ""))} disabled={busy} /></label></>}
      <PrivacyChallenge onToken={setCaptcha} resetKey={reset} purpose="claim" />
      <button className="button button--primary" type="submit" disabled={busy || !captcha}>{busy ? "Verifying…" : phase === "email" ? "Send email code" : "Verify claim email"}</button>
      {phase === "code" && <button className="deletion-link" type="button" disabled={busy} onClick={clear}>Start again</button>}
    </form> : <>{status && <ClaimBalancePanel status={status} busy={busy} link={link} selected={selected} onSelect={setSelected} onSetup={setup} onClaim={pay} />}
      <button className="deletion-link" disabled={busy} onClick={refresh}>Refresh claim status</button>
      <button className="deletion-link" disabled={busy} onClick={end}>End claim session</button>
    </>}
    <p className="deletion-small">Verification lasts 20 minutes and stays in this tab. No code or access token is saved in browser storage. Need help? Email chorezy@revolvo.tech.</p>
  </section>;
}
