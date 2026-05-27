import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { supportHighlights } from "@/lib/experience-data";

async function OrderSuccessPage({ searchParams }) {
  const values = await searchParams;
  const orderNumber = typeof values?.order === "string" ? values.order : null;
  const invoiceNumber = typeof values?.invoice === "string" ? values.invoice : null;

  return (
    <div className="flex flex-col gap-6 py-8">
      <section className="section-frame rounded-[2.6rem] p-10 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h1 className="mt-6 text-4xl font-black text-[var(--primary-deep)]">Thank you! Your order has been placed.</h1>
        {orderNumber ? <p className="mt-3 text-lg font-semibold text-emerald-700">Order number: {orderNumber}</p> : null}
        {invoiceNumber ? <p className="mt-2 text-sm font-semibold text-[var(--primary-deep)]">Invoice reference: {invoiceNumber}</p> : null}
        <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
          Cash on Delivery remains pending until order processing and delivery. You can track saved orders and invoice documents from your account.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/account/orders" className="rounded-[1rem] px-4 py-3">
            View Order Details
          </ButtonLink>
          <ButtonLink href="/products" variant="secondary" className="rounded-[1rem] px-4 py-3">
            Continue Shopping
          </ButtonLink>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {supportHighlights.map((item) => (
          <div key={item.title} className="section-frame rounded-[2rem] p-6">
            <p className="text-lg font-bold text-[var(--primary-deep)]">{item.title}</p>
            <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{item.detail}</p>
          </div>
        ))}
      </section>

      <div className="text-center text-sm text-[var(--muted)]">
        Need faster assistance? Reach the team from the <Link href="/support" className="font-semibold text-[var(--primary)]">support center</Link>.
      </div>
    </div>
  );
}

export {
  OrderSuccessPage as default
};
