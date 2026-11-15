"use client";
import { usePathname } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { isPrivateRoute } from "../privacy/routes";
import { publicAnalyticsEvent } from "../privacy/analytics";

/** Public marketing analytics must not receive staff routes or record identifiers. */
export function SiteAnalytics() {
  const pathname = usePathname();
  return isPrivateRoute(pathname) ? null : (
    <Analytics beforeSend={publicAnalyticsEvent} />
  );
}
