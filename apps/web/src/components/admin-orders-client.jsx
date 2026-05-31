"use client";

import { useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";

const orderStatuses = ["PENDING", "CONFIRMED", "PACKAGING_COMPLETE", "DISPATCHED", "DELIVERED", "CANCELLED"];
const paymentStatuses = ["PENDING", "COMPLETED", "FAILED", "CANCELLED", "REFUNDED", "PARTIAL", "PAID"];

function AdminOrdersClient() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [state, setState] = useState("loading");
  const toast = useToast();

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  async function load() {
    try {
      setOrders(await adminApi.orders());
      setState("ready");
    } catch {
      setState("error");
    }
  }

  async function updateOrder(order, patch) {
    try {
      await adminApi.updateOrder(order.id, patch);
      await load();
      toast.show("Order updated.", "success");
    } catch {
      toast.show("Could not update order. Please try again.", "error");
    }
  }

  const filtered = useMemo(() => {
    const text = search.toLowerCase().trim();
    return orders.filter((order) => {
      const matchesStatus = statusFilter ? order.status === statusFilter : true;
      const matchesPayment = paymentFilter ? order.paymentStatus === paymentFilter : true;
      const haystack = [
        order.orderNumber,
        order.user?.companyName,
        order.user?.fullName,
        order.emailSnapshot,
        order.mobileSnapshot,
        order.deliveryAddress?.companyName,
        order.deliveryAddress?.contactName,
        order.deliveryAddress?.phone,
        order.billingAddress?.companyName,
        order.status,
        order.paymentStatus,
        order.paymentMethod,
        formatOrderText(order.lineItems)
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return matchesStatus && matchesPayment && (!text || haystack.includes(text));
    });
  }, [orders, paymentFilter, search, statusFilter]);

  const summary = useMemo(() => ({
    total: orders.length,
    pending: orders.filter((order) => ["PENDING", "CONFIRMED", "PACKAGING_COMPLETE", "DISPATCHED"].includes(order.status)).length,
    delivered: orders.filter((order) => order.status === "DELIVERED").length,
    cancelled: orders.filter((order) => order.status === "CANCELLED").length
  }), [orders]);

  if (state === "loading") {
    return <OrderSkeleton />;
  }

  if (state === "error") {
    return <p className="section-frame rounded-[1rem] p-6 text-sm font-semibold text-rose-700">Could not load live orders. Check the admin session or API connection and try again.</p>;
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-4">
        <SummaryCard label="Total Orders" value={summary.total} />
        <SummaryCard label="Active" value={summary.pending} />
        <SummaryCard label="Delivered" value={summary.delivered} />
        <SummaryCard label="Cancelled" value={summary.cancelled} />
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_12rem_12rem]">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order, customer, mobile, product..." className="w-full rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm" />
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm">
          <option value="">All orders</option>
          {orderStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
        </select>
        <select value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} className="rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm">
          <option value="">All payments</option>
          {paymentStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
        </select>
      </div>

      <DataTable
        columns={["Order", "Customer", "Products", "Amount", "Order Status", "Payment", "Method", "Created"]}
        rows={filtered.map((order) => [
          <DetailCell key={`${order.id}-order`} primary={order.orderNumber} secondary={order.invoices?.[0]?.invoiceNumber ? `Invoice: ${order.invoices[0].invoiceNumber}` : "Invoice pending"} />,
          <DetailCell key={`${order.id}-customer`} primary={getCustomerName(order)} secondary={getCustomerContact(order)} />,
          formatOrderItems(order.lineItems),
          formatCurrency(Number(order.totalAmount ?? 0)),
          <select key={`${order.id}-status`} value={order.status} onChange={(event) => updateOrder(order, { status: event.target.value })} className="rounded-[0.35rem] border border-black/10 px-2 py-2 text-xs">
            {orderStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
          </select>,
          <select key={`${order.id}-payment`} value={order.paymentStatus} onChange={(event) => updateOrder(order, { paymentStatus: event.target.value })} className="rounded-[0.35rem] border border-black/10 px-2 py-2 text-xs">
            {paymentStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
          </select>,
          <StatusBadge key={`${order.id}-method`} value={order.paymentMethod ?? "COD"} />,
          <DetailCell key={`${order.id}-date`} primary={new Date(order.createdAt).toLocaleDateString("en-IN")} secondary={new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} />
        ])}
        emptyState="No order records are available yet."
      />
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

function getCustomerName(order) {
  return order.user?.companyName ?? order.user?.fullName ?? order.deliveryAddress?.companyName ?? order.deliveryAddress?.contactName ?? order.billingAddress?.companyName ?? "Guest customer";
}

function getCustomerContact(order) {
  return [
    order.mobileSnapshot ?? order.deliveryAddress?.phone ?? order.user?.phone,
    order.emailSnapshot ?? order.deliveryAddress?.email ?? order.user?.email,
    order.deliveryAddress?.city
  ]
    .filter(Boolean)
    .join(" | ");
}

function formatOrderText(lineItems = []) {
  return Array.isArray(lineItems) ? lineItems.map((item) => `${item.description} ${item.quantity} ${item.sku ?? ""}`).join(" ") : "";
}

function formatOrderItems(lineItems = []) {
  if (!Array.isArray(lineItems) || lineItems.length === 0) {
    return "No line items";
  }

  return (
    <div className="grid min-w-[14rem] gap-2 text-xs leading-5">
      {lineItems.map((item, index) => (
        <div key={`${item.productId ?? item.description}-${index}`}>
          <p className="font-bold text-[var(--primary-deep)]">{item.description}</p>
          <p className="text-[var(--muted)]">
            {item.sku ? `SKU: ${item.sku} | ` : ""}
            {item.fragrance ? `Fragrance: ${item.fragrance} | ` : ""}
            Size: {item.size ?? item.variantLabel ?? item.unit ?? "Standard"} | Qty: {item.quantity}
          </p>
        </div>
      ))}
    </div>
  );
}

function OrderSkeleton() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((card) => <div key={card} className="h-24 animate-pulse rounded-[1.25rem] bg-white" />)}
      </div>
      <div className="section-frame rounded-[1rem] p-6">
        <div className="animate-pulse">
          <div className="h-4 w-80 rounded bg-slate-100" />
          <div className="mt-4 grid gap-3">
            {[0, 1, 2].map((row) => <div key={row} className="h-16 rounded-[1rem] bg-white" />)}
          </div>
        </div>
      </div>
    </div>
  );
}

export {
  AdminOrdersClient
};
