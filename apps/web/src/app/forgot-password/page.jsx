import { ForgotPasswordForm } from "@/components/password-recovery-forms";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";

const metadata = pageMetadata(
  "Forgot Password",
  "Reset a Bhavy Traders customer password using the saved security passkey, registered email, and mobile number."
);

function ForgotPasswordPage() {
  return (
    <div className="grid gap-6 py-8">
      <PageHero
        eyebrow="Secure Recovery"
        title="Reset password without OTP."
        description="Use your saved passkey and verified account details to change a customer password. Old passkeys are never revealed."
        ctaLabel="Back to Login"
        ctaHref="/login"
      />
      <ForgotPasswordForm />
    </div>
  );
}

export {
  ForgotPasswordPage as default,
  metadata
};
