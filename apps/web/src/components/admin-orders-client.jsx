"use client";

import { useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { adminApi } from "@/lib/admin-store";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";

const orderStatuses = ["PENDING", "CONFIRMED", "PACKAGING_COMPLETE", "DISPATCHED", "DELIVERED", "CANCELLED"];
const paymentStatuses = ["PENDING", "COMPLETED", "FAILED", "CANCELLED", "REFUNDED", "PARTIAL", "PAID"];

function AdminOrdersClient() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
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
    if (!text) return orders;
    return orders.filter((order) =>
      [
        order.orderNumber,
        order.user?.companyName,
        order.user?.fullName,
        order.status,
        order.paymentStatus,
        order.paymentMethod,
        formatOrderText(order.lineItems)
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(text)
    );
  }, [orders, search]);

  const rows = filtered.map((order) => [
        order.orderNumber,
        order.user?.companyName ?? order.deliveryAddress?.companyName ?? order.billingAddress?.companyName ?? "Guest customer",
        formatOrderItems(order.lineItems),
        formatCurrency(Number(order.totalAmount ?? 0)),
        <select key={`${order.id}-status`} value={order.status} onChange={(event) => updateOrder(order, { status: event.target.value })} className="rounded-[0.35rem] border border-black/10 px-2 py-2 text-xs">
          {orderStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
        </select>,
        <select key={`${order.id}-payment`} value={order.paymentStatus} onChange={(event) => updateOrder(order, { paymentStatus: event.target.value })} className="rounded-[0.35rem] border border-black/10 px-2 py-2 text-xs">
          {paymentStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
        </select>,
        order.paymentMethod ?? "COD",
        new Date(order.createdAt).toLocaleDateString("en-IN")
      ]);

  if (state === "loading") {
    return <p className="section-frame rounded-[1rem] p-6 text-sm text-[var(--muted)]">Loading orders...</p>;
  }

  if (state === "error") {
    return <p className="section-frame rounded-[1rem] p-6 text-sm font-semibold text-rose-700">Could not load live orders. Check the admin session or API connection and try again.</p>;
  }

  return (
    <div className="grid gap-4">
      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search orders, customer, product, payment..." className="w-full rounded-[0.35rem] border border-black/10 px-4 py-3 text-sm md:w-96" />
      <DataTable
        columns={["Order ID", "Customer", "Product Variants", "Amount", "Order Status", "Payment Status", "Method", "Date"]}
        rows={rows}
        emptyState="No order records are available yet."
      />
    </div>
  );
}

function formatOrderText(lineItems = []) {
  return Array.isArray(lineItems) ? lineItems.map((item) => `${item.description} ${item.quantity}`).join(" ") : "";
}

function formatOrderItems(lineItems = []) {
  if (!Array.isArray(lineItems) || lineItems.length === 0) {
    return "No line items";
  }

  return (
    <div className="grid gap-2 text-xs leading-5">
      {lineItems.map((item, index) => (
        <div key={`${item.productId ?? item.description}-${index}`}>
          <p className="font-bold text-[var(--primary-deep)]">{item.description}</p>
          <p className="text-[var(--muted)]">
            {item.fragrance ? `Fragrance: ${item.fragrance} | ` : ""}
            Size: {item.size ?? item.variantLabel ?? item.unit ?? "Standard"} | Qty: {item.quantity}
          </p>
        </div>
      ))}
    </div>
  );
}

export {
  AdminOrdersClient
};
