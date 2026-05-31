"use client";

import { useCallback, useEffect, useState } from "react";
import { DataTable } from "@/components/data-table";
import { SecurityPasskeyCard } from "@/components/security-passkey-card";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { useToast } from "@/components/toast-provider";

function AdminSecurityClient() {
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generatedPasskey, setGeneratedPasskey] = useState(null);

  const load = useCallback(async function loadSecurityRecords() {
    setLoading(true);
    try {
      const [requestRows, logRows] = await Promise.all([
        adminApi.passkeyResetRequests(),
        adminApi.securityLogs()
      ]);
      setRequests(Array.isArray(requestRows) ? requestRows : []);
      setLogs(Array.isArray(logRows) ? logRows : []);
    } catch (error) {
      toast.show(error.message || "Could not load security records.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  async function approve(requestId) {
    try {
      const response = await adminApi.approvePasskeyReset(requestId, "Approved from admin security console");
      if (response.passkey) {
        setGeneratedPasskey(response.passkey);
      }
      toast.show("New passkey generated. Save/share it securely now.", "success");
      await load();
    } catch (error) {
      toast.show(error.message || "Could not approve passkey request.", "error");
    }
  }

  async function reject(requestId) {
    try {
      await adminApi.rejectPasskeyReset(requestId, "Rejected from admin security console");
      toast.show("Passkey reset request rejected.", "success");
      await load();
    } catch (error) {
      toast.show(error.message || "Could not reject passkey request.", "error");
    }
  }

  const pendingRequests = requests.filter((request) => request.status === "PENDING");

  return (
    <div className="grid gap-6">
      {generatedPasskey ? (
        <SecurityPasskeyCard
          passkey={generatedPasskey}
          title="New Customer Passkey"
          description="This newly generated passkey is shown only once to the admin. Share it with the verified customer through a secure channel, then close this card. The old passkey is invalid now."
          continueLabel="I Saved It, Hide"
          onContinue={() => setGeneratedPasskey(null)}
        />
      ) : null}

      <section className="table-panel rounded-[2rem] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">Passkey resets</p>
            <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">Pending customer passkey requests</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">Approve only after verifying the customer outside the website.</p>
          </div>
          <button type="button" onClick={load} className="rounded-[1rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-bold text-[var(--primary-deep)]">
            Refresh
          </button>
        </div>
        <div className="mt-6">
          <DataTable
            columns={["Customer", "Mobile", "Requested", "Status", "Action"]}
            rows={pendingRequests.map((request) => [
              request.user?.fullName ?? request.email,
              request.mobile,
              request.requestedAt ? new Date(request.requestedAt).toLocaleString("en-IN") : "-",
              <StatusBadge key={`${request.id}-status`} value={request.status} />,
              <div key={`${request.id}-actions`} className="flex flex-wrap gap-2">
                <button type="button" onClick={() => approve(request.id)} className="rounded-[0.75rem] bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Approve</button>
                <button type="button" onClick={() => reject(request.id)} className="rounded-[0.75rem] border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Reject</button>
              </div>
            ])}
            emptyState={loading ? "Loading passkey requests..." : "No pending passkey reset requests."}
          />
        </div>
      </section>

      <section className="table-panel rounded-[2rem] p-6">
        <h2 className="text-2xl font-black text-[var(--primary-deep)]">Recent security logs</h2>
        <div className="mt-6">
          <DataTable
            columns={["Event", "User", "Result", "Message", "Date"]}
            rows={logs.map((log) => [
              log.eventType,
              log.user?.email ?? "Unknown",
              log.success ? "Success" : "Failed",
              log.message,
              log.createdAt ? new Date(log.createdAt).toLocaleString("en-IN") : "-"
            ])}
            emptyState={loading ? "Loading security logs..." : "No security logs yet."}
          />
        </div>
      </section>
    </div>
  );
}

export {
  AdminSecurityClient
};
