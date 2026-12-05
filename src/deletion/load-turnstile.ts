type TurnstileApi = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    chorezyTurnstileReady?: () => void;
  }
}

type ScriptState = "idle" | "loading" | "failed" | TurnstileApi;
let state: ScriptState = "idle";
const listeners = new Set<() => void>();

export function subscribeToTurnstile(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getTurnstileState() { return state; }
export function getInitialTurnstileState(): ScriptState { return "idle"; }

function updateTurnstileState(next: ScriptState) {
  state = next;
  listeners.forEach(listener => listener());
}

function loadScript(retry: boolean) {
  const script = document.createElement("script");

  function finish(api?: TurnstileApi) {
    window.clearTimeout(timeout);
    delete window.chorezyTurnstileReady;
    script.onerror = null;
    if (api) {
      updateTurnstileState(api);
      return;
    }

    script.remove();
    if (retry) window.setTimeout(() => loadScript(false), 600);
    else updateTurnstileState("failed");
  }

  const timeout = window.setTimeout(() => finish(), 10_000);
  // The browser's script load event can precede Cloudflare's API readiness.
  window.chorezyTurnstileReady = () => finish(window.turnstile);
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=chorezyTurnstileReady";
  script.async = true;
  script.onerror = () => finish();
  document.head.append(script);
}

export function loadTurnstile() {
  if (state !== "idle" && state !== "failed") return;
  updateTurnstileState("loading");
  loadScript(true);
}
