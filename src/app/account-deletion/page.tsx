import type { Metadata } from "next";
import Link from "next/link";
import { Footer, Navigation } from "@/App";
import { DeletionRequestForm } from "@/deletion/request-form";
import "./deletion.css";

export const metadata: Metadata = { title: "Delete your Chorezy account", description: "Request deletion of your Chorezy account and associated personal data, and check your request status.",
  alternates: { canonical: "/account-deletion/" }, robots: { index: false, follow: true } };
export default function AccountDeletionPage() {
  return <><Navigation /><main className="deletion-main shell">
    <header className="deletion-intro"><p className="eyebrow">Account privacy</p><h1>Delete your Chorezy account</h1>
      <p>Request deletion and check its progress here, even if you’ve uninstalled the app. You can also start from Account settings in the app.</p>
      <p>This is a request to delete your account and associated personal data, not temporary deactivation. Submitting does not immediately erase records or cancel active chores.</p>
      <Link href="/privacy/">Read the privacy notice</Link>
    </header><DeletionRequestForm />
    <section className="deletion-explanation"><h2>What happens next?</h2>
      <p>Keep your request reference. Any next steps and information about retained records will appear in your request status. A request receipt is not confirmation that deletion is complete.</p>
      <p>Access to this page does not depend on your current country. Marketplace availability is a separate matter.</p>
    </section></main><Footer /></>;
}
