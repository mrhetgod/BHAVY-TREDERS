"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";

function AdminCustomersClient() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [state, setState] = useState("loading");

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const records = await adminApi.customers({ search });
        if (active) {
          setCustomers(records);
          setState("ready");
        }
      } catch {
        if (active) setState("error");
      }
    }, search ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h1 className="text-3xl font-black text-[var(--primary-deep)]">Customer Directory</h1>
      <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
        Verified account identity and recorded commerce activity. Sensitive profile changes remain customer-managed or require a separate approval workflow.
      </p>
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search name, company, email, phone or GSTIN"
        className="mt-6 w-full rounded-[0.35rem] border border-black/10 px-4 py-3 text-sm md:max-w-lg"
      />
      {state === "loading" ? <p className="mt-6 text-sm text-[var(--muted)]">Loading customers...</p> : null}
      {state === "error" ? <p className="mt-6 text-sm font-semibold text-rose-700">Unable to load customers. Check the admin session or API connection and try again.</p> : null}
      {state === "ready" ? <div className="mt-6">
          <DataTable
            columns={["Customer", "Company", "Contact", "Verification", "Orders", "Addresses", "Joined"]}
            rows={customers.map((customer) => [
              customer.fullName,
              customer.companyName ?? "-",
              [customer.email, customer.phone].filter(Boolean).join(" | "),
              <StatusBadge key={`${customer.id}-verified`} value={customer.emailVerifiedAt ? "Verified" : "Pending"} />,
              customer._count?.orders ?? 0,
              customer._count?.addresses ?? 0,
              new Date(customer.createdAt).toLocaleDateString("en-IN")
            ])}
            emptyState="No matching customer accounts."
          />
        </div> : null}
    </section>
  );
}

export {
  AdminCustomersClient
};
