"use client";

import { useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { useToast } from "@/components/toast-provider";

const statuses = ["PENDING", "APPROVED", "PROCESSING", "COMPLETED", "REJECTED"];

function AdminBulkOrdersClient() {
  const [orders, setOrders] = useState([]);
  const [state, setState] = useState("loading");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const toast = useToast();

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  async function load() {
    try {
      setOrders(await adminApi.bulkOrders());
      setState("ready");
    } catch {
      setState("error");
    }
  }

  async function updateStatus(order, status) {
    try {
      await adminApi.updateBulkOrder(order.id, status);
      await load();
      toast.show("Bulk order status updated.", "success");
    } catch {
      toast.show("Could not update bulk order status.", "error");
    }
  }

  const filteredOrders = useMemo(() => {
    const text = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter ? order.status === statusFilter : true;
      const haystack = [
        order.customerName,
        order.companyName,
        order.phone,
        order.email,
        order.product?.name,
        order.product?.sku,
        order.product?.brand?.name,
        order.product?.category?.name,
        order.deliveryLocation,
        order.message,
        order.status
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return matchesStatus && (!text || haystack.includes(text));
    });
  }, [orders, search, statusFilter]);

  const pendingCount = orders.filter((order) => order.status === "PENDING").length;
  const activeCount = orders.filter((order) => ["APPROVED", "PROCESSING"].includes(order.status)).length;
  const completedCount = orders.filter((order) => order.status === "COMPLETED").length;

  if (state === "loading") {
    return <BulkOrderSkeleton />;
  }

  if (state === "error") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm font-semibold text-rose-700">Unable to load bulk requests. Check the admin session or API connection and try again.</p>;
  }

  return (
    <div className="grid gap-6">
      <section className="table-panel rounded-[2rem] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">Bulk Desk</p>
            <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">Bulk Order Requests</h1>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-[var(--muted)]">
              Bulk requests are saved separately from normal checkout, do not deduct stock automatically, and can be approved or processed after supplier arrangement.
            </p>
          </div>
          <div className="rounded-[1rem] border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            Admin dashboard only. No email or WhatsApp sending.
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <SummaryCard label="Total" value={orders.length} />
          <SummaryCard label="Pending" value={pendingCount} />
          <SummaryCard label="Active" value={activeCount} />
          <SummaryCard label="Completed" value={completedCount} />
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-[1fr_12rem]">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search customer, product, city, phone..." className="w-full rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm" />
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm">
            <option value="">All statuses</option>
            {statuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
          </select>
        </div>

        <div className="mt-6">
          <DataTable
            columns={["Customer", "Product", "Qty / Stock", "Delivery / Note", "Date", "Status", "Action"]}
            rows={filteredOrders.map((order) => [
              <DetailCell key={`${order.id}-customer`} primary={order.customerName} secondary={[order.companyName, order.phone, order.email].filter(Boolean).join(" | ")} />,
              <DetailCell key={`${order.id}-product`} primary={order.product?.name} secondary={[order.product?.sku, order.product?.brand?.name, order.product?.category?.name].filter(Boolean).join(" | ")} />,
              <DetailCell key={`${order.id}-qty`} primary={`${order.requestedQuantity} requested`} secondary={`${order.currentStock} stock at request time`} />,
              <p key={`${order.id}-note`} className="max-w-[22rem] leading-6 text-[var(--muted)] line-clamp-4">{[order.deliveryLocation, order.preferredDeliveryTime, order.message].filter(Boolean).join(" - ") || "-"}</p>,
              <DetailCell key={`${order.id}-date`} primary={new Date(order.createdAt).toLocaleDateString("en-IN")} secondary={new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} />,
              <StatusBadge key={`${order.id}-status`} value={order.status.replace(/_/g, " ")} />,
              <select key={`${order.id}-action`} value={order.status} onChange={(event) => updateStatus(order, event.target.value)} className="rounded-[0.35rem] border border-black/10 px-3 py-2 text-sm">
                {statuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
              </select>
            ])}
            emptyState="No bulk order requests yet."
          />
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div className="rounded-[1.25rem] border border-[var(--border)] bg-white p-4 shadow-[0_14px_28px_rgba(11,61,145,0.06)]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{label}</p>
      <p className="mt-2 text-2xl font-black text-[var(--primary-deep)]">{value}</p>
    </div>
  );
}

function DetailCell({ primary, secondary }) {
  return (
    <div className="min-w-[10rem]">
      <p className="font-bold">{primary || "-"}</p>
      {secondary ? <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{secondary}</p> : null}
    </div>
  );
}

function BulkOrderSkeleton() {
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <div className="animate-pulse">
        <div className="h-8 w-72 rounded bg-slate-200" />
        <div className="mt-3 h-4 w-full max-w-3xl rounded bg-slate-100" />
        <div className="mt-6 grid gap-3">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="h-16 rounded-[1.2rem] bg-white shadow-[0_12px_24px_rgba(11,61,145,0.06)]" />
          ))}
        </div>
      </div>
    </section>
  );
}

export {
  AdminBulkOrdersClient
};
