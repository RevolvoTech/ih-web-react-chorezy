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
  const [waitlistSize, setWaitlistSize] = useState<"flexible" | "compact" | null>(null);
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const isWaitlist = purpose === "waitlist";
  const size = isWaitlist ? waitlistSize : "flexible";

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
    if (!ready || !key || !size || !container.current || !window.turnstile) return;
    const api = window.turnstile;
    const id = api.render(container.current, { sitekey: key, theme: "light", size,
      ...(isWaitlist && { action: "waitlist", appearance: "always" }),
      callback: (token: string) => { setError(""); callback.current(token); },
      "expired-callback": () => callback.current(""),
      "timeout-callback": () => callback.current(""),
      "error-callback": () => { callback.current(""); setError("The human check could not load. Retry or reload this page."); },
    });
    return () => { api.remove(id); callback.current(""); };
  }, [ready, key, size, isWaitlist, resetKey]);
  const scriptError = () => setError("The human check could not load. Reload this page to try again.");
  const scriptReady = () => {
    if (window.turnstile) setReady(true);
    else scriptError();
  };
  return <>{key && <Script id={scriptId} src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    strategy="afterInteractive" onLoad={scriptReady} onReady={scriptReady} onError={scriptError} />}
    <div ref={container} />
    {isWaitlist && key && !ready && !error && <p className="field-help" role="status">Loading security check…</p>}
    {(!key || error) && <p role="alert">{error || unavailable[purpose]}</p>}
  </>;
}
