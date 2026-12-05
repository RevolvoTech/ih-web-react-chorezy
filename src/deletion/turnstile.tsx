"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getInitialTurnstileState, getTurnstileState, loadTurnstile, subscribeToTurnstile } from "./load-turnstile";

const unavailable = {
  account: "Account verification is not available on this website yet. No request has been submitted.",
  claim: "Claim verification is not available on this website yet. No request has been submitted.",
  waitlist: "Waitlist signups are temporarily unavailable. Please try again later.",
};

export function PrivacyChallenge({ onToken, resetKey, purpose = "account" }: { onToken: (token: string) => void; resetKey: number; purpose?: keyof typeof unavailable }) {
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  useEffect(() => { callback.current = onToken; }, [onToken]);
  const script = useSyncExternalStore(subscribeToTurnstile, getTurnstileState, getInitialTurnstileState);
  const api = typeof script === "object" ? script : null;
  const [error, setError] = useState("");
  const [waitlistSize, setWaitlistSize] = useState<"flexible" | "compact" | null>(null);
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const isWaitlist = purpose === "waitlist";
  const size = isWaitlist ? waitlistSize : "flexible";

  useEffect(() => {
    if (key && getTurnstileState() === "idle") loadTurnstile();
  }, [key]);

  useEffect(() => {
    const element = container.current;
    if (!isWaitlist || !element || !key) return;
    const observer = new ResizeObserver(([entry]) => {
      // Cloudflare's horizontal widget requires at least 300px.
      setWaitlistSize(entry.contentRect.width >= 300 ? "flexible" : "compact");
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [isWaitlist, key]);

  useEffect(() => {
    if (!api || !key || !size || !container.current) return;
    const id = api.render(container.current, { sitekey: key, theme: "light", size,
      ...(isWaitlist && { action: "waitlist", appearance: "always" }),
      callback: (token: string) => { setError(""); callback.current(token); },
      "expired-callback": () => callback.current(""),
      "timeout-callback": () => callback.current(""),
      "error-callback": () => { callback.current(""); setError("The human check could not load. Retry or reload this page."); },
    });
    return () => { api.remove(id); callback.current(""); };
  }, [api, key, size, isWaitlist, resetKey]);
  return <>
    <div ref={container} />
    {isWaitlist && key && (script === "idle" || script === "loading") && <p className="field-help" role="status">Loading security check…</p>}
    {key && script === "failed" && <div>
      <p role="alert">The security check could not load.</p>
      <button className="button button--secondary" onClick={loadTurnstile} type="button">Retry security check</button>
    </div>}
    {(!key || error) && <p role="alert">{error || unavailable[purpose]}</p>}
  </>;
}
