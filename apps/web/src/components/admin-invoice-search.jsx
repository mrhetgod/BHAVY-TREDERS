"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Search } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { apiUrl } from "@/lib/api-url";

function AdminInvoiceSearch() {
  const [query, setQuery] = useState("");
  const [liveInvoices, setLiveInvoices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    fetch(apiUrl("/invoices"), {
      credentials: "include",
      signal: controller.signal
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load live invoices.");
        }
        return response.json();
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.items ?? [];
        setLiveInvoices(list.map(mapApiInvoice));
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setFetchError("Could not load live invoices. Check the admin session or API connection and try again.");
        }
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => controller.abort();
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return liveInvoices;
    }

    return liveInvoices.filter((invoice) =>
      `${invoice.invoiceId} ${invoice.orderId} ${invoice.customer} ${invoice.month} ${invoice.year}`
        .toLowerCase()
        .includes(term)
    );
  }, [liveInvoices, query]);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
        <span>{isLoading ? "Loading invoices" : "Live database invoices"}</span>
        <span>{filtered.length} shown</span>
      </div>
      {fetchError ? <p className="text-sm text-amber-700">{fetchError}</p> : null}
      <label className="flex items-center gap-3 rounded-[1rem] border border-[var(--border)] bg-white px-4 shadow-[0_10px_24px_rgba(11,61,145,0.05)]">
        <Search className="h-4 w-4 text-[var(--muted)]" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full bg-transparent py-3 text-sm outline-none"
          placeholder="Search invoice number, order number, month, year, or customer"
        />
      </label>

      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-y-3">
          <thead>
            <tr>
              {["Invoice No.", "Order No.", "Customer", "Month", "Year", "Amount", "Status", "PDF"].map((column) => (
                <th key={column} className="px-3 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((invoice) => (
              <tr key={invoice.invoiceId} className="rounded-[1.2rem] bg-white shadow-[0_12px_24px_rgba(11,61,145,0.06)]">
                <td className={cellClass}>{invoice.invoiceId}</td>
                <td className={cellClass}>{invoice.orderId}</td>
                <td className={cellClass}>{invoice.customer}</td>
                <td className={cellClass}>{invoice.month}</td>
                <td className={cellClass}>{invoice.year}</td>
                <td className={cellClass}>{invoice.amount}</td>
                <td className={cellClass}><StatusBadge value={invoice.status} /></td>
                <td className={cellClass}>
                  <Link
                    href={apiUrl(`/invoices/download?invoiceNumber=${encodeURIComponent(invoice.invoiceId)}`)}
                    className="inline-flex items-center gap-2 rounded-[0.8rem] bg-[var(--primary)] px-3 py-2 text-xs font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr className="rounded-[1.2rem] bg-white shadow-[0_12px_24px_rgba(11,61,145,0.06)]">
                <td colSpan={8} className="rounded-[1.2rem] border border-[var(--border)] px-4 py-8 text-sm leading-7 text-[var(--muted)]">
                  {fetchError || (isLoading ? "Loading invoices..." : "No invoice matched this search.")}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const cellClass = "border-y border-[var(--border)] px-3 py-4 text-sm text-[var(--foreground)] first:rounded-l-[1.2rem] first:border-l last:rounded-r-[1.2rem] last:border-r";

function mapApiInvoice(invoice) {
  const issuedAt = invoice.issuedAt ? new Date(invoice.issuedAt) : null;
  const month =
    invoice.invoiceMonth ??
    (issuedAt ? issuedAt.toLocaleString("en-IN", { month: "short" }) : "");
  const year = invoice.invoiceYear ?? (issuedAt ? issuedAt.getFullYear() : "");
  const customer =
    invoice.order?.user?.companyName ??
    invoice.order?.user?.fullName ??
    invoice.quote?.customerName ??
    "Customer";

  return {
    invoiceId: invoice.invoiceNumber,
    orderId: invoice.order?.orderNumber ?? invoice.quote?.quoteNumber ?? "-",
    customer,
    month: String(month),
    year: String(year),
    amount: formatCurrency(invoice.totalAmount),
    status: invoice.order?.status?.replace(/_/g, " ") ?? "Stored"
  };
}

function formatCurrency(value) {
  return Number(value ?? 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });
}

export {
  AdminInvoiceSearch
};
