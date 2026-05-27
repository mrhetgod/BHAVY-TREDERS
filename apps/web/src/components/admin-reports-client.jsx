"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { MetricCard } from "@/components/metric-card";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { formatCurrency } from "@/lib/utils";

function AdminReportsClient() {
  const [reports, setReports] = useState(null);
  const [state, setState] = useState("loading");

  useEffect(() => {
    queueMicrotask(async () => {
      try {
        setReports(await adminApi.reports());
        setState("ready");
      } catch {
        setState("error");
      }
    });
  }, []);

  if (state === "loading") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm text-[var(--muted)]">Loading reports...</p>;
  }

  if (state === "error" || !reports) {
    return <p className="section-frame rounded-[2rem] p-6 text-sm font-semibold text-rose-700">Unable to load reports. Check the admin session or API connection and try again.</p>;
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Total sales" value={formatCurrency(reports.totals.sales)} />
        <MetricCard label="Total orders" value={reports.totals.orders} />
        <MetricCard label="Total customers" value={reports.totals.customers} />
        <MetricCard label="Average order" value={formatCurrency(reports.totals.averageOrderValue)} />
        <MetricCard label="Inventory value" value={formatCurrency(reports.totals.inventoryValue)} />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <BarPanel title="Monthly Sales" rows={reports.salesByMonth} money />
        <BarPanel title="Daily Orders" rows={reports.ordersByDay} />
        <BarPanel title="Payment Methods" rows={reports.paymentMethod} />
        <BarPanel title="Payment Status" rows={reports.paymentStatus} />
      </div>

      <section className="table-panel rounded-[2rem] p-6">
        <h2 className="text-2xl font-black text-[var(--primary-deep)]">Top Selling Products</h2>
        <div className="mt-6">
          <DataTable
            columns={["Product", "Quantity", "Revenue"]}
            rows={reports.topProducts.map((item) => [item.name, item.quantity, formatCurrency(item.revenue)])}
            emptyState="No order line items yet. Reports will populate after live orders."
          />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <ReportTable title="Low Stock Report" rows={reports.lowStock} />
        <ReportTable title="Out of Stock Report" rows={reports.outOfStock} />
      </div>
    </div>
  );
}

function BarPanel({ title, rows, money = false }) {
  const max = Math.max(1, ...rows.map((item) => Number(item.value)));
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h2 className="text-2xl font-black text-[var(--primary-deep)]">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--muted)]">No real data yet.</p>
      ) : (
        <div className="mt-6 grid gap-3">
          {rows.map((item) => (
            <div key={item.label} className="grid gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-black">{item.label}</span>
                <span className="text-[var(--muted)]">{money ? formatCurrency(item.value) : item.value}</span>
              </div>
              <div className="h-3 rounded-full bg-[var(--surface-soft)]">
                <div className="h-3 rounded-full bg-[var(--primary)]" style={{ width: `${Math.max(4, (Number(item.value) / max) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ReportTable({ title, rows }) {
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h2 className="text-2xl font-black text-[var(--primary-deep)]">{title}</h2>
      <div className="mt-6">
        <DataTable
          columns={["Product", "SKU", "Brand", "Category", "Stock", "Status"]}
          rows={rows.map((item) => [
            item.name,
            item.sku,
            item.brand,
            item.category,
            item.stock,
            <StatusBadge key={item.id} value={item.status.replace(/_/g, " ")} />
          ])}
          emptyState="No products in this report."
        />
      </div>
    </section>
  );
}

export {
  AdminReportsClient
};
