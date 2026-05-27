"use client";

import { useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { MetricCard } from "@/components/metric-card";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { formatCurrency } from "@/lib/utils";

function AdminInventoryClient() {
  const [inventory, setInventory] = useState(null);
  const [search, setSearch] = useState("");
  const [state, setState] = useState("loading");

  useEffect(() => {
    queueMicrotask(async () => {
      try {
        setInventory(await adminApi.inventory());
        setState("ready");
      } catch {
        setState("error");
      }
    });
  }, []);

  const products = useMemo(() => {
    const rows = inventory?.products ?? [];
    const text = search.trim().toLowerCase();
    if (!text) return rows;
    return rows.filter((product) =>
      [product.name, product.sku, product.brand?.name, product.category?.name, product.supplier?.name, product.stockStatus]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(text)
    );
  }, [inventory, search]);

  if (state === "loading") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm text-[var(--muted)]">Loading inventory...</p>;
  }

  if (state === "error" || !inventory) {
    return <p className="section-frame rounded-[2rem] p-6 text-sm font-semibold text-rose-700">Unable to load inventory. Check the admin session or API connection and try again.</p>;
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Total products" value={inventory.totalProducts} />
        <MetricCard label="Total stock" value={inventory.totalStock} />
        <MetricCard label="Low stock" value={inventory.lowStockProducts} />
        <MetricCard label="Out of stock" value={inventory.outOfStockProducts} />
        <MetricCard label="Stock value" value={formatCurrency(inventory.stockValue)} />
      </section>

      <section className="table-panel rounded-[2rem] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-black text-[var(--primary-deep)]">Inventory Stock</h1>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search stock table..." className="w-full rounded-[0.35rem] border border-black/10 px-4 py-3 text-sm md:w-80" />
        </div>
        <div className="mt-6">
          <DataTable
            columns={["Product", "SKU", "Brand", "Category", "Current Stock", "Low Alert", "Value", "Status"]}
            rows={products.map((product) => [
              product.name,
              product.sku,
              product.brand?.name,
              product.category?.name,
              product.currentStock,
              product.reorderLevel,
              formatCurrency(product.currentStock * Number(product.sellingPrice ?? product.priceMin ?? 0)),
              <StatusBadge key={product.id} value={(product.effectiveStockStatus ?? product.stockStatus).replace(/_/g, " ")} />
            ])}
            emptyState="No inventory products found."
          />
        </div>
      </section>

      <section className="table-panel rounded-[2rem] p-6">
        <h2 className="text-2xl font-black text-[var(--primary-deep)]">Stock History</h2>
        <div className="mt-6">
          <DataTable
            columns={["Date", "Product", "Type", "Quantity", "Before", "After", "Reason"]}
            rows={inventory.history.map((entry) => [
              new Date(entry.createdAt).toLocaleString("en-IN"),
              entry.product?.name ?? entry.productId,
              entry.type,
              entry.quantity,
              entry.beforeQty,
              entry.afterQty,
              entry.reason ?? "-"
            ])}
            emptyState="No stock history yet."
          />
        </div>
      </section>
    </div>
  );
}

export {
  AdminInventoryClient
};
