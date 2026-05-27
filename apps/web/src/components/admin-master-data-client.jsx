"use client";

import { useEffect, useMemo, useState } from "react";
import { Edit3, Plus, Save, Trash2 } from "lucide-react";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";

const configs = {
  categories: {
    title: "Category Management",
    load: adminApi.categories,
    create: adminApi.createCategory,
    update: adminApi.updateCategory,
    remove: adminApi.deleteCategory,
    empty: { name: "", summary: "", description: "", isActive: true },
    fields: [["name", "Category name"], ["summary", "Summary"], ["description", "Description"]]
  },
  brands: {
    title: "Brand Management",
    load: adminApi.brands,
    create: adminApi.createBrand,
    update: adminApi.updateBrand,
    remove: adminApi.deleteBrand,
    empty: { name: "", description: "", logoPath: "", isActive: true },
    fields: [["name", "Brand name"], ["description", "Description"], ["logoPath", "Logo path"]]
  },
  suppliers: {
    title: "Supplier Management",
    load: adminApi.suppliers,
    create: adminApi.createSupplier,
    update: adminApi.updateSupplier,
    remove: adminApi.deleteSupplier,
    empty: { name: "", contactName: "", email: "", phone: "", companyName: "", address: "", notes: "", isActive: true },
    fields: [["name", "Supplier name"], ["contactName", "Contact person"], ["email", "Email"], ["phone", "Phone"], ["companyName", "Company"], ["address", "Address"], ["notes", "Notes"]]
  }
};

function AdminMasterDataClient({ type }) {
  const config = configs[type];
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(config.empty);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    queueMicrotask(load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  async function load() {
    try {
      setRecords(await config.load());
    } catch {
      setError("Unable to load records. Check the admin session or API connection and try again.");
    }
  }

  const filtered = useMemo(() => {
    const text = search.toLowerCase().trim();
    if (!text) return records;
    return records.filter((record) => JSON.stringify(record).toLowerCase().includes(text));
  }, [records, search]);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!form.name?.trim()) {
      setError("Name is required.");
      return;
    }
    if (type === "categories" && (!form.summary?.trim() || !form.description?.trim())) {
      setError("Category summary and description are required.");
      return;
    }
    try {
      if (editing) {
        await config.update(editing.id, form);
        setMessage("Record updated in database.");
      } else {
        await config.create(form);
        setMessage("Record added to database.");
      }
      reset();
      await load();
    } catch {
      setError("Could not save this record. Please try again.");
    }
  }

  function reset() {
    setEditing(null);
    setForm(config.empty);
  }

  async function remove(record) {
    if (!window.confirm(`Delete ${record.name}? Existing linked products stay safe.`)) {
      return;
    }
    try {
      await config.remove(record.id);
      setMessage("Record hidden from active admin/user lists.");
      await load();
    } catch {
      setError("Could not remove this record. Please try again.");
    }
  }

  return (
    <div className="grid gap-6">
      <section className="table-panel rounded-[2rem] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-[var(--primary-deep)]">{config.title}</h1>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">Create, update, search, and safely hide records stored in the backend database.</p>
          </div>
          <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-[0.35rem] bg-black px-4 py-3 text-sm font-bold text-white">
            <Plus className="h-4 w-4" />
            New
          </button>
        </div>

        <form onSubmit={submit} className="mt-6 grid gap-4 rounded-[1rem] border border-[var(--border)] bg-white p-5">
          <h2 className="text-xl font-black text-black">{editing ? `Edit ${editing.name}` : "Add new"}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {config.fields.map(([key, label]) => (
              <label key={key} className={key === "description" || key === "address" || key === "notes" ? "md:col-span-3" : ""}>
                <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">{label}</span>
                <input value={form[key] ?? ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })} className="w-full rounded-[0.35rem] border border-black/10 px-3 py-3 text-sm" />
              </label>
            ))}
            <label>
              <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">Status</span>
              <select value={String(form.isActive)} onChange={(event) => setForm({ ...form, isActive: event.target.value === "true" })} className="w-full rounded-[0.35rem] border border-black/10 px-3 py-3 text-sm">
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="inline-flex items-center gap-2 rounded-[0.35rem] bg-[var(--accent)] px-5 py-3 text-sm font-bold text-black">
              <Save className="h-4 w-4" />
              Save
            </button>
            {editing ? <button type="button" onClick={reset} className="rounded-[0.35rem] border border-black/10 px-5 py-3 text-sm font-bold">Cancel</button> : null}
          </div>
          {message ? <p className="text-sm font-semibold text-emerald-700">{message}</p> : null}
          {error ? <p className="text-sm font-semibold text-rose-700">{error}</p> : null}
        </form>
      </section>

      <section className="table-panel rounded-[2rem] p-6">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records..." className="w-full rounded-[0.35rem] border border-black/10 px-4 py-3 text-sm md:w-96" />
        <div className="mt-6">
          <DataTable
            columns={type === "suppliers" ? ["Name", "Contact", "Email", "Phone", "Products", "Status", "Actions"] : ["Name", "Description", "Products", "Status", "Actions"]}
            rows={filtered.map((record) => type === "suppliers"
              ? [
                  record.name,
                  record.contactName ?? record.companyName ?? "-",
                  record.email ?? "-",
                  record.phone ?? "-",
                  record._count?.products ?? 0,
                  <StatusBadge key={`${record.id}-status`} value={record.isActive ? "Active" : "Inactive"} />,
                  <Actions key={record.id} record={record} onEdit={() => { setEditing(record); setForm({ ...config.empty, ...record }); }} onDelete={() => remove(record)} />
                ]
              : [
                  record.name,
                  record.description ?? record.summary ?? "-",
                  record._count?.products ?? 0,
                  <StatusBadge key={`${record.id}-status`} value={record.isActive ? "Active" : "Inactive"} />,
                  <Actions key={record.id} record={record} onEdit={() => { setEditing(record); setForm({ ...config.empty, ...record }); }} onDelete={() => remove(record)} />
                ]
            )}
          />
        </div>
      </section>
    </div>
  );
}

function Actions({ onEdit, onDelete }) {
  return (
    <div className="flex gap-2">
      <button type="button" onClick={onEdit} className="rounded-[0.35rem] border border-black/10 p-2" aria-label="Edit"><Edit3 className="h-4 w-4" /></button>
      <button type="button" onClick={onDelete} className="rounded-[0.35rem] border border-rose-200 p-2 text-rose-600" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
    </div>
  );
}

export {
  AdminMasterDataClient
};
