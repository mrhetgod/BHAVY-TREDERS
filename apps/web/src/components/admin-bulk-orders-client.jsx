"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { useToast } from "@/components/toast-provider";

const statuses = ["PENDING", "APPROVED", "PROCESSING", "COMPLETED", "REJECTED"];

function AdminBulkOrdersClient() {
  const [orders, setOrders] = useState([]);
  const [state, setState] = useState("loading");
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

  if (state === "loading") {
    return <BulkOrderSkeleton />;
  }

  if (state === "error") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm font-semibold text-rose-700">Unable to load bulk requests. Check the admin session or API connection and try again.</p>;
  }

  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h1 className="text-3xl font-black text-[var(--primary-deep)]">Bulk Order Requests</h1>
      <p className="mt-2 max-w-3xl text-sm leading-7 text-[var(--muted)]">
        Bulk requests are saved separately from normal checkout, do not deduct stock automatically, and can be approved or processed after supplier arrangement.
      </p>
      <div className="mt-6">
        <DataTable
          columns={["Customer", "Product", "Requested Qty", "Current Stock", "Brand", "Category", "Delivery / Note", "Date", "Status", "Action"]}
          rows={orders.map((order) => [
            <div key={`${order.id}-customer`}><p className="font-bold">{order.customerName}</p><p className="text-xs text-[var(--muted)]">{order.phone} {order.email ? `| ${order.email}` : ""}</p></div>,
            order.product?.name,
            order.requestedQuantity,
            order.currentStock,
            order.product?.brand?.name,
            order.product?.category?.name,
            <p key={`${order.id}-note`} className="max-w-[18rem] leading-6 text-[var(--muted)] line-clamp-3">{[order.deliveryLocation, order.message].filter(Boolean).join(" - ") || "-"}</p>,
            new Date(order.createdAt).toLocaleDateString("en-IN"),
            <StatusBadge key={`${order.id}-status`} value={order.status.replace(/_/g, " ")} />,
            <select key={`${order.id}-action`} value={order.status} onChange={(event) => updateStatus(order, event.target.value)} className="rounded-[0.35rem] border border-black/10 px-3 py-2 text-sm">
              {statuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
            </select>
          ])}
          emptyState="No bulk order requests yet."
        />
      </div>
    </section>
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
