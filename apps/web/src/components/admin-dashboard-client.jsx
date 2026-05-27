"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { MetricCard } from "@/components/metric-card";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { formatCurrency } from "@/lib/utils";

function AdminDashboardClient() {
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [state, setState] = useState("loading");

  useEffect(() => {
    queueMicrotask(async () => {
      try {
        const [dashboardData, orderData] = await Promise.all([
          adminApi.dashboard(),
          adminApi.orders()
        ]);
        setDashboard(dashboardData);
        setOrders(orderData.slice(0, 8));
        setState("ready");
      } catch {
        setState("error");
      }
    });
  }, []);

  if (state === "loading") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm text-[var(--muted)]">Loading admin dashboard...</p>;
  }

  if (state === "error" || !dashboard) {
    return <p className="section-frame rounded-[2rem] p-6 text-sm font-semibold text-rose-700">Unable to load dashboard data. Check the admin session or API connection and try again.</p>;
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Products" value={dashboard.productCount} />
        <MetricCard label="Orders" value={dashboard.orderCount} />
        <MetricCard label="Revenue" value={formatCurrency(dashboard.revenue)} />
        <MetricCard label="Low / out stock" value={`${dashboard.lowStockCount} / ${dashboard.outOfStockCount}`} />
      </section>

      <section className="table-panel rounded-[2rem] p-6">
        <h2 className="text-2xl font-black text-[var(--primary-deep)]">Latest Orders</h2>
        <div className="mt-6">
          <DataTable
            columns={["Order ID", "Customer", "Amount", "Order Status", "Payment", "Date"]}
            rows={orders.map((order) => [
              order.orderNumber,
              order.user?.companyName ?? order.deliveryAddress?.companyName ?? "Guest customer",
              formatCurrency(Number(order.totalAmount ?? 0)),
              <StatusBadge key={`${order.id}-status`} value={order.status.replace(/_/g, " ")} />,
              <StatusBadge key={`${order.id}-payment`} value={order.paymentStatus.replace(/_/g, " ")} />,
              new Date(order.createdAt).toLocaleDateString("en-IN")
            ])}
            emptyState="No orders yet."
          />
        </div>
      </section>
    </div>
  );
}

export {
  AdminDashboardClient
};
