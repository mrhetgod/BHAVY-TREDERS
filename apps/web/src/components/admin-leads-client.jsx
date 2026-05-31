"use client";

import { useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";

const leadTypeLabels = {
  CONTACT: "Contact",
  RFQ: "RFQ",
  BULK_ORDER: "Bulk Order",
  DISTRIBUTOR: "Distributor",
  SUPPORT: "Support"
};

const inquiryTypes = ["CONTACT", "SUPPORT", "DISTRIBUTOR", "BULK_ORDER"];
const statusOptions = ["NEW", "QUALIFIED", "IN_PROGRESS", "CLOSED"];

function AdminLeadsClient({ type = "", mode }) {
  const isRfqDesk = mode === "rfq" || type === "RFQ";
  const [leads, setLeads] = useState([]);
  const [state, setState] = useState("loading");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  useEffect(() => {
    let mounted = true;
    queueMicrotask(async () => {
      try {
        const leadData = await adminApi.leads(isRfqDesk ? { type: "RFQ" } : {});
        if (mounted) {
          setLeads(leadData);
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
  }, [isRfqDesk]);

  const baseRecords = useMemo(
    () => leads.filter((lead) => (isRfqDesk ? lead.type === "RFQ" : lead.type !== "RFQ")),
    [isRfqDesk, leads]
  );

  const filteredRecords = useMemo(() => {
    const text = search.trim().toLowerCase();
    return baseRecords.filter((lead) => {
      const matchesStatus = statusFilter ? lead.status === statusFilter : true;
      const matchesType = typeFilter ? lead.type === typeFilter : true;
      const haystack = [
        lead.name,
        lead.companyName,
        lead.email,
        lead.phone,
        lead.subject,
        lead.context,
        lead.sourcePage,
        lead.message,
        lead.city,
        lead.gstNumber,
        lead.quantityHint,
        lead.status,
        lead.type
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return matchesStatus && matchesType && (!text || haystack.includes(text));
    });
  }, [baseRecords, search, statusFilter, typeFilter]);

  const summary = useMemo(() => {
    const open = baseRecords.filter((lead) => lead.status !== "CLOSED").length;
    const todayKey = new Date().toDateString();
    return {
      total: baseRecords.length,
      newRecords: baseRecords.filter((lead) => lead.status === "NEW").length,
      open,
      today: baseRecords.filter((lead) => new Date(lead.createdAt).toDateString() === todayKey).length
    };
  }, [baseRecords]);

  const title = isRfqDesk ? "RFQ Dashboard" : "Inquiry Dashboard";
  const description = isRfqDesk
    ? "Review quotation requests separately from normal orders and bulk stock requests. Use this desk to understand product, quantity, contact, source page, and assignment."
    : "Review contact, support, FAQ, return-policy, and distributor inquiries in a focused desk. RFQ and bulk order requests stay in their own admin pages.";

  if (state === "loading") {
    return <AdminRequestSkeleton />;
  }

  if (state === "error") {
    return <p className="section-frame rounded-[2rem] p-6 text-sm font-semibold text-rose-700">Unable to load requests. Check the admin API session and try again.</p>;
  }

  return (
    <div className="grid gap-6">
      <section className="table-panel rounded-[2rem] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">
              {isRfqDesk ? "Quotation Queue" : "Customer Help Desk"}
            </p>
            <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">{title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)]">{description}</p>
          </div>
          <div className="rounded-[1rem] border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            Saved in database only. No admin email or WhatsApp sending.
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <SummaryCard label="Total" value={summary.total} />
          <SummaryCard label="New" value={summary.newRecords} />
          <SummaryCard label="Open" value={summary.open} />
          <SummaryCard label="Today" value={summary.today} />
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-[1fr_12rem_12rem]">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={isRfqDesk ? "Search RFQ by customer, product, city, GST..." : "Search inquiry by customer, contact, subject..."}
            className="w-full rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm"
          />
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm">
            <option value="">All statuses</option>
            {statusOptions.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
          </select>
          {!isRfqDesk ? (
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm">
              <option value="">All inquiry types</option>
              {inquiryTypes.map((entry) => <option key={entry} value={entry}>{leadTypeLabels[entry]}</option>)}
            </select>
          ) : (
            <div className="rounded-[0.75rem] border border-black/10 px-4 py-3 text-sm font-semibold text-[var(--muted)]">RFQ only</div>
          )}
        </div>

        <div className="mt-6">
          <DataTable
            columns={["Customer", "Contact", "Request", "Message", "Status", "Assigned", "Created"]}
            rows={filteredRecords.map((lead) => [
              <DetailCell key={`${lead.id}-customer`} primary={lead.name} secondary={[lead.companyName, lead.city, lead.gstNumber ? `GST: ${lead.gstNumber}` : ""].filter(Boolean).join(" | ")} />,
              <DetailCell key={`${lead.id}-contact`} primary={lead.phone || "-"} secondary={lead.email} />,
              <DetailCell key={`${lead.id}-request`} primary={isRfqDesk ? lead.subject ?? lead.context ?? "RFQ request" : leadTypeLabels[lead.type] ?? lead.type} secondary={[lead.quantityHint ? `Qty: ${lead.quantityHint}` : "", lead.sourcePage ?? lead.context].filter(Boolean).join(" | ")} />,
              <MessageCell key={`${lead.id}-message`} value={lead.message} />,
              <StatusBadge key={`${lead.id}-status`} value={lead.status.replace(/_/g, " ")} />,
              lead.assignedTo?.fullName ?? "Unassigned",
              <DetailCell key={`${lead.id}-date`} primary={new Date(lead.createdAt).toLocaleDateString("en-IN")} secondary={new Date(lead.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} />
            ])}
            emptyState={isRfqDesk ? "No RFQ requests yet." : "No inquiry records yet."}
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

function MessageCell({ value }) {
  return (
    <p className="max-w-[22rem] text-sm leading-6 text-[var(--muted)] line-clamp-4">
      {value || "-"}
    </p>
  );
}

function AdminRequestSkeleton() {
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <div className="animate-pulse">
        <div className="h-4 w-40 rounded bg-slate-100" />
        <div className="mt-3 h-8 w-64 rounded bg-slate-200" />
        <div className="mt-3 h-4 w-full max-w-2xl rounded bg-slate-100" />
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((card) => <div key={card} className="h-24 rounded-[1.25rem] bg-white" />)}
        </div>
        <div className="mt-6 grid gap-3">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-16 rounded-[1.2rem] bg-white shadow-[0_12px_24px_rgba(11,61,145,0.06)]" />
          ))}
        </div>
      </div>
    </section>
  );
}

export {
  AdminLeadsClient
};
