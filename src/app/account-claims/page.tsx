import type { Metadata } from "next";
import { Footer, Navigation } from "@/App";
import { ClaimForm } from "@/claims/form";
import "../account-deletion/deletion.css";
export const metadata: Metadata = { title: "Claim your remaining Chorezy balance", description: "Verify a closed-account balance claim and arrange payment securely.",
  alternates: { canonical: "/account-claims/" }, robots: { index: false, follow: false } };
export default function AccountClaimsPage() {
  return <><Navigation /><main className="deletion-main shell"><header className="deletion-intro"><p className="eyebrow">Remaining balance</p>
    <h1>Claim your remaining balance</h1><p>Closing your Chorezy account does not forfeit money we owe you. Verify your claim email to arrange payment.</p>
    <p>You can also contact chorezy@revolvo.tech with your closure reference. Bank payout timing follows your Stripe account’s settings.</p>
  </header><ClaimForm /></main><Footer /></>;
}
