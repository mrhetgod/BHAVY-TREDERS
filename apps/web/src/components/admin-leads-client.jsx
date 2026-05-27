"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { useToast } from "@/components/toast-provider";

const leadTypeLabels = {
  CONTACT: "Contact",
  RFQ: "RFQ",
  BULK_ORDER: "Bulk Order",
  DISTRIBUTOR: "Distributor",
  SUPPORT: "Support"
};

function AdminLeadsClient({ type = "" }) {
  const [leads, setLeads] = useState([]);
  const [bulkOrders, setBulkOrders] = useState([]);
  const [notifyRequests, setNotifyRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [state, setState] = useState("loading");
  const toast = useToast();

  useEffect(() => {
    let mounted = true;
    queueMicrotask(async () => {
      try {
        const [leadData, bulkOrderData, notifyData, notificationData] = await Promise.all([
          adminApi.leads(type ? { type } : {}),
          type ? Promise.resolve([]) : adminApi.bulkOrders(),
          type === "RFQ" || !type ? adminApi.notifyRequests() : Promise.resolve([]),
          adminApi.notifications()
        ]);

        if (mounted) {
          setLeads(leadData);
          setBulkOrders(bulkOrderData);
          setNotifyRequests(notifyData);
          setNotifications(notificationData);
          setState("ready");
        }
      } catch {
        if (mounted) {
          setState("error");
        }
      }
    });

    return () => {
      mounted = false;
    };
  }, [type]);

  const title = type === "RFQ" ? "Request Quote Desk" : "Lead Management";
  const description = type === "RFQ"
    ? "Review RFQ submissions and notify-me requests from product pages before converting them into quotations."
    : "Track contact, support, FAQ, return-policy, RFQ, bulk, distributor, and notify-me requests routed from public and account forms.";
  const filteredLeads = useMemo(() => leads, [leads]);

  async function retryDelivery(id) {
    try {
      await adminApi.retryNotification(id);
      setNotifications(await adminApi.notifications());
      toast.show("Notification delivery retried.", "success");
    } catch {
      toast.show("Notification retry failed.", "error");
    }
  }

  if (state === "loading") {
    return <AdminRequestSkeleton />;
  }

  if (state === "error") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm font-semibold text-rose-700">Unable to load requests. Check the admin API session and try again.</p>;
  }

  return (
    <div className="grid gap-6">
      <section className="table-panel rounded-[2rem] p-6">
        <h1 className="text-3xl font-black text-[var(--primary-deep)]">{title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)]">{description}</p>
        <div className="mt-6">
          <DataTable
            columns={["Type", "Customer", "Company", "Contact", "Source / Subject", "Message", "Status", "Assigned To", "Created"]}
            rows={filteredLeads.map((lead) => [
              leadTypeLabels[lead.type] ?? lead.type,
              <DetailCell key={`${lead.id}-customer`} primary={lead.name} secondary={lead.city} />,
              lead.companyName,
              [lead.email, lead.phone].filter(Boolean).join(" | "),
              <DetailCell key={`${lead.id}-source`} primary={lead.subject ?? lead.context ?? lead.sourcePage ?? "-"} secondary={lead.sourcePage ?? "-"} />,
              <MessageCell key={`${lead.id}-message`} value={lead.message} />,
              <StatusBadge key={`${lead.id}-status`} value={lead.status.replace(/_/g, " ")} />,
              lead.assignedTo?.fullName ?? "Unassigned",
              new Date(lead.createdAt).toLocaleDateString("en-IN")
            ])}
            emptyState={type === "RFQ" ? "No RFQ requests yet." : "No leads yet."}
          />
        </div>
      </section>

      {!type ? (
        <section className="table-panel rounded-[2rem] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black text-[var(--primary-deep)]">Bulk Order Requests</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">Stock-independent bulk requests from public and logged-in customer forms.</p>
            </div>
            <Link href="/admin/bulk-orders" className="rounded-[0.35rem] border border-black/10 bg-white px-4 py-2 text-sm font-bold text-[var(--primary-deep)]">
              Manage Status
            </Link>
          </div>
          <div className="mt-6">
            <DataTable
              columns={["Customer", "Product", "Requested Qty", "Contact", "Delivery / Note", "Status", "Created"]}
              rows={bulkOrders.map((order) => [
                <DetailCell key={`${order.id}-customer`} primary={order.customerName} secondary={order.companyName ?? order.deliveryLocation} />,
                order.product?.name ?? order.productId,
                order.requestedQuantity,
                [order.phone, order.email].filter(Boolean).join(" | ") || "No contact saved",
                <MessageCell key={`${order.id}-message`} value={[order.deliveryLocation, order.message].filter(Boolean).join(" - ")} />,
                <StatusBadge key={`${order.id}-status`} value={order.status.replace(/_/g, " ")} />,
                new Date(order.createdAt).toLocaleDateString("en-IN")
              ])}
              emptyState="No bulk order requests yet."
            />
          </div>
        </section>
      ) : null}

      {type === "RFQ" || !type ? (
        <section className="table-panel rounded-[2rem] p-6">
          <h2 className="text-2xl font-black text-[var(--primary-deep)]">Notify Me Requests</h2>
          <div className="mt-6">
            <DataTable
              columns={["Product", "Customer", "Contact", "Message", "Notified", "Created"]}
              rows={notifyRequests.map((request) => [
                request.product?.name ?? "Product",
                request.user?.fullName ?? request.name ?? "Guest",
                [request.email ?? request.user?.email, request.phone ?? request.user?.phone].filter(Boolean).join(" | ") || "No contact saved",
                request.message ?? "-",
                <StatusBadge key={`${request.id}-status`} value={request.isNotified ? "Notified" : "Pending"} />,
                new Date(request.createdAt).toLocaleDateString("en-IN")
              ])}
              emptyState="No notify-me requests yet."
            />
          </div>
        </section>
      ) : null}

      <section className="table-panel rounded-[2rem] p-6">
        <h2 className="text-2xl font-black text-[var(--primary-deep)]">Delivery Status</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Email and official WhatsApp attempts for saved customer requests.</p>
        <div className="mt-6">
          <DataTable
            columns={["Request", "Channel", "Recipient", "Status", "Created", "Action"]}
            rows={notifications.map((entry) => [
              entry.eventType.replaceAll("_", " "),
              entry.channel,
              entry.recipient === "not-configured" ? "Setup required" : entry.recipient,
              <StatusBadge key={`${entry.id}-delivery`} value={entry.status.replaceAll("_", " ")} />,
              new Date(entry.createdAt).toLocaleDateString("en-IN"),
              entry.manualActionUrl ? (
                <a key={`${entry.id}-open`} href={entry.manualActionUrl} target="_blank" rel="noreferrer" className="font-semibold underline">Open WhatsApp</a>
              ) : entry.status !== "SENT" ? (
                <button key={`${entry.id}-retry`} type="button" onClick={() => retryDelivery(entry.id)} className="font-semibold underline">Retry</button>
              ) : "-"
            ])}
            emptyState="No notification delivery records yet."
          />
        </div>
      </section>
    </div>
  );
}

function DetailCell({ primary, secondary }) {
  return (
    <div>
      <p className="font-bold">{primary || "-"}</p>
      {secondary ? <p className="mt-1 text-xs text-[var(--muted)]">{secondary}</p> : null}
    </div>
  );
}

function MessageCell({ value }) {
  return (
    <p className="max-w-[18rem] text-sm leading-6 text-[var(--muted)] line-clamp-3">
      {value || "-"}
    </p>
  );
}

function AdminRequestSkeleton() {
  return (
    <div className="grid gap-6">
      {[0, 1, 2].map((section) => (
        <section key={section} className="table-panel rounded-[2rem] p-6">
          <div className="animate-pulse">
            <div className="h-8 w-64 rounded bg-slate-200" />
            <div className="mt-3 h-4 w-full max-w-2xl rounded bg-slate-100" />
            <div className="mt-6 grid gap-3">
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-16 rounded-[1.2rem] bg-white shadow-[0_12px_24px_rgba(11,61,145,0.06)]" />
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

export {
  AdminLeadsClient
};
