"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { MetricCard } from "@/components/metric-card";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { formatCurrency } from "@/lib/utils";

function AdminPaymentsClient() {
  const [payments, setPayments] = useState([]);
  const [state, setState] = useState("loading");

  useEffect(() => {
    queueMicrotask(async () => {
      try {
        setPayments(await adminApi.payments());
        setState("ready");
      } catch {
        setState("error");
      }
    });
  }, []);

  const completed = payments.filter((payment) => ["Completed", "Paid"].includes(payment.status));
  const pending = payments.filter((payment) => payment.status === "Pending");
  const failed = payments.filter((payment) => payment.status === "Failed");
  const refunded = payments.filter((payment) => payment.status === "Refunded");

  if (state === "loading") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm text-[var(--muted)]">Loading payments...</p>;
  }

  if (state === "error") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm font-semibold text-rose-700">Unable to load payment records. Check the admin session or API connection and try again.</p>;
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="COD order value" value={formatCurrency(payments.reduce((sum, item) => sum + item.amount, 0))} />
        <MetricCard label="Collected" value={formatCurrency(completed.reduce((sum, item) => sum + item.amount, 0))} />
        <MetricCard label="Collection pending" value={pending.length} />
        <MetricCard label="Failed/refunded" value={failed.length + refunded.length} />
      </section>
      <section className="table-panel rounded-[2rem] p-6">
        <h1 className="text-3xl font-black text-[var(--primary-deep)]">Cash on Delivery Status</h1>
        <div className="mt-6">
          <DataTable
            columns={["Order Reference", "Customer", "Amount", "Method", "Collection Status", "Date"]}
            rows={payments.map((payment) => [
              payment.orderReference,
              payment.customer,
              formatCurrency(payment.amount),
              payment.method,
              <StatusBadge key={payment.orderReference} value={payment.status} />,
              new Date(payment.date).toLocaleDateString("en-IN")
            ])}
            emptyState="No COD order collection records yet."
          />
        </div>
      </section>
    </div>
  );
}

export {
  AdminPaymentsClient
};
