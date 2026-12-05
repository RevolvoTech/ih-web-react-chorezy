"use client";
import Script from "next/script";
import { useEffect, useId, useRef, useState } from "react";

type TurnstileApi = { render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void };
declare global { interface Window { turnstile?: TurnstileApi } }

const unavailable = {
  account: "Account verification is not available on this website yet. No request has been submitted.",
  claim: "Claim verification is not available on this website yet. No request has been submitted.",
  waitlist: "Waitlist signups are temporarily unavailable. Please try again later.",
};

export function PrivacyChallenge({ onToken, resetKey, purpose = "account" }: { onToken: (token: string) => void; resetKey: number; purpose?: keyof typeof unavailable }) {
  const scriptId = useId();
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  useEffect(() => { callback.current = onToken; }, [onToken]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!ready || !key || !container.current || !window.turnstile) return;
    const api = window.turnstile;
    const waitlistOptions = purpose === "waitlist"
      ? { action: "waitlist", appearance: "interaction-only", size: "compact" }
      : {};
    const id = api.render(container.current, { sitekey: key, theme: "light", size: "flexible", ...waitlistOptions,
      callback: (token: string) => { setError(""); callback.current(token); },
      "expired-callback": () => callback.current(""),
      "timeout-callback": () => callback.current(""),
      "error-callback": () => { callback.current(""); setError("The human check could not load. Retry or reload this page."); },
    });
    return () => { api.remove(id); callback.current(""); };
  }, [ready, key, purpose, resetKey]);
  const scriptError = () => setError("The human check could not load. Reload this page to try again.");
  const scriptReady = () => {
    if (window.turnstile) setReady(true);
    else scriptError();
  };
  return <>{key && <Script id={scriptId} src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    strategy="afterInteractive" onLoad={scriptReady} onReady={scriptReady} onError={scriptError} />}
    <div ref={container} />
    {(!key || error) && <p role="alert">{error || unavailable[purpose]}</p>}
  </>;
}
