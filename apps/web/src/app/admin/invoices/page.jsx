import { AdminInvoiceSearch } from "@/components/admin-invoice-search";
import { MetricCard } from "@/components/metric-card";

function AdminInvoicesPage() {
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">Invoice Operations</p>
      <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">Stored GST invoice PDFs</h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--muted)]">
        Every completed order can keep its invoice details in the database. Admin can search by invoice number, order number, month, year, or customer and download the invoice as PDF.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <MetricCard label="Stored invoices" value="Live fetch" />
        <MetricCard label="Search keys" value="No. / month / year" />
        <MetricCard label="Download" value="PDF only" />
      </div>
      <div className="mt-6">
        <AdminInvoiceSearch />
      </div>
    </section>
  );
}

export {
  AdminInvoicesPage as default
};
