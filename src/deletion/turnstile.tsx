"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type TurnstileApi = { render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void };
declare global { interface Window { turnstile?: TurnstileApi } }

export function PrivacyChallenge({ onToken, resetKey, purpose = "account" }: { onToken: (token: string) => void; resetKey: number; purpose?: "account" | "claim" }) {
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  useEffect(() => { callback.current = onToken; }, [onToken]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  useEffect(() => {
    if (!ready || !key || !container.current || !window.turnstile) return;
    const api = window.turnstile;
    const id = api.render(container.current, { sitekey: key, theme: "light", size: "flexible",
      callback: (token: string) => { setError(""); callback.current(token); },
      "expired-callback": () => callback.current(""),
      "timeout-callback": () => callback.current(""),
      "error-callback": () => { callback.current(""); setError("The human check could not load. Retry or reload this page."); },
    });
    return () => { api.remove(id); callback.current(""); };
  }, [ready, key, resetKey]);
  return <>{key && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    strategy="afterInteractive" onReady={() => setReady(true)} onError={() => setError("The human check could not load. Reload this page to try again.")} />}
    <div ref={container} />
    {(!key || error) && <p role="alert">{error || `${purpose === "claim" ? "Claim" : "Account"} verification is not available on this website yet. No request has been submitted.`}</p>}
  </>;
}
