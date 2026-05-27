"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { apiUrl } from "@/lib/api-url";
import { formatCurrency } from "@/lib/utils";

function AccountInvoicesClient() {
  const [invoices, setInvoices] = useState([]);
  const [state, setState] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    fetch(apiUrl("/invoices"), { credentials: "include", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Invoice request failed.");
        return response.json();
      })
      .then((data) => {
        setInvoices(Array.isArray(data) ? data : data?.items ?? []);
        setState("ready");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setState("error");
      });

    return () => controller.abort();
  }, []);

  return (
    <section className="table-panel rounded-[2rem] p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">Invoice Center</p>
      <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">GST, tax, and proforma documents</h1>
      {state === "error" ? <p className="mt-4 text-sm font-semibold text-rose-700">Could not load invoices. Please log in again or try later.</p> : null}
      <div className="mt-6">
        <DataTable
          columns={["Invoice ID", "Order ID", "Amount", "Status", "Issue Date", "PDF"]}
          rows={invoices.map((invoice) => [
            invoice.invoiceNumber,
            invoice.order?.orderNumber ?? invoice.quote?.quoteNumber ?? "-",
            formatCurrency(Number(invoice.totalAmount ?? 0)),
            <StatusBadge key={`${invoice.id}-status`} value={invoice.order?.status?.replace(/_/g, " ") ?? "Stored"} />,
            invoice.issuedAt ? new Date(invoice.issuedAt).toLocaleDateString("en-IN") : "-",
            <Link
              key={`${invoice.id}-download`}
              href={apiUrl(`/invoices/download?invoiceNumber=${encodeURIComponent(invoice.invoiceNumber)}`)}
              className="rounded-[0.35rem] bg-[var(--primary)] px-3 py-2 text-xs font-bold text-white"
            >
              Download PDF
            </Link>
          ])}
          emptyState={state === "loading" ? "Loading invoices..." : "No invoices have been generated for this account yet."}
        />
      </div>
    </section>
  );
}

function AccountQuotesClient() {
  const [quotes, setQuotes] = useState([]);
  const [state, setState] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    fetch(apiUrl("/quotes"), { credentials: "include", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Quotation request failed.");
        return response.json();
      })
      .then((data) => {
        setQuotes(Array.isArray(data) ? data : data?.items ?? []);
        setState("ready");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setState("error");
      });

    return () => controller.abort();
  }, []);

  return (
    <section className="table-panel rounded-[2rem] p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">Quotations</p>
      <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">Track quotation approvals</h1>
      <p className="mt-3 text-sm text-[var(--muted)]">Submitted RFQ requests remain visible under Inquiry until an approved quotation is issued.</p>
      {state === "error" ? <p className="mt-4 text-sm font-semibold text-rose-700">Could not load quotations. Please log in again or try later.</p> : null}
      <div className="mt-6">
        <DataTable
          columns={["Quote ID", "Amount", "Status", "Valid Until", "Updated"]}
          rows={quotes.map((quote) => [
            quote.quoteNumber,
            formatCurrency(Number(quote.totalAmount ?? 0)),
            <StatusBadge key={`${quote.id}-status`} value={String(quote.status).replace(/_/g, " ")} />,
            quote.validUntil ? new Date(quote.validUntil).toLocaleDateString("en-IN") : "-",
            new Date(quote.updatedAt).toLocaleDateString("en-IN")
          ])}
          emptyState={state === "loading" ? "Loading quotations..." : "No quotations have been issued for this account yet."}
        />
      </div>
    </section>
  );
}

export {
  AccountInvoicesClient,
  AccountQuotesClient
};
