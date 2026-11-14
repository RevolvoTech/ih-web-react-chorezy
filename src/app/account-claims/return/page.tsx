import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Navigation } from "@/App";
import "../../account-deletion/deletion.css";
export const metadata: Metadata = { title: "Return to your Chorezy balance claim", alternates: { canonical: "/account-claims/return/" }, robots: { index: false, follow: false } };
export default function ClaimReturnPage() {
  return <><Navigation /><main className="deletion-main shell"><section className="deletion-card"><h1>Return to your claim tab</h1>
    <p>You can close this tab and return to your original claim tab to refresh status and continue payment.</p>
    <p>Leaving Stripe setup does not confirm that payout details are complete or that money has been paid.</p>
    <Link className="deletion-link" href="/account-claims/">Verify your claim again</Link>
  </section></main><Footer /></>;
}
