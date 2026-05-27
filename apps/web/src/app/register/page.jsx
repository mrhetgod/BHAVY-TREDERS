import { RegisterForm } from "@/components/register-form";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";

const metadata = pageMetadata(
  "Register",
  "Create a Bhavy Traders account with billing, GST, and delivery details for order and invoice generation."
);

function RegisterPage() {
  return (
    <div className="grid gap-6 py-8">
      <PageHero
        eyebrow="Customer Registration"
        title="Create an account with invoice-ready billing details."
        description="Save company, GST, PAN, phone, billing address, and delivery details before checkout so generated invoices do not carry blank customer fields."
        ctaLabel="Already Registered? Login"
        ctaHref="/login"
      />
      <RegisterForm />
    </div>
  );
}

export {
  RegisterPage as default,
  metadata
};
