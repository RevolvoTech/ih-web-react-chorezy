import type { BeforeSendEvent } from "@vercel/analytics/next";
import { isPrivateRoute } from "./routes";

/** The SDK can remain loaded after client navigation. Filter the event's own
 * URL, rather than capturing the marketing page where its script first loaded. */
export function publicAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  try {
    const url = new URL(event.url, "https://chorezy.com");
    if (!/^https?:$/.test(url.protocol) || isPrivateRoute(decodeURIComponent(url.pathname))) return null;
    return event;
  } catch {
    return null;
  }
}
