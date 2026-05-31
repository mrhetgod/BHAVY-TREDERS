import { LostPasskeyForm } from "@/components/password-recovery-forms";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";

const metadata = pageMetadata(
  "Lost Passkey",
  "Request a new Bhavy Traders customer security passkey when the old passkey is lost."
);

function LostPasskeyPage() {
  return (
    <div className="grid gap-6 py-8">
      <PageHero
        eyebrow="Passkey Help"
        title="Lost your security passkey?"
        description="For your security, old passkeys cannot be recovered. Submit a reset request for admin approval and a new one-time passkey."
        ctaLabel="Use Passkey Recovery"
        ctaHref="/forgot-password"
      />
      <LostPasskeyForm />
    </div>
  );
}

export {
  LostPasskeyPage as default,
  metadata
};
