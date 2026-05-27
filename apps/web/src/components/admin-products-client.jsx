"use client";

import { useEffect, useMemo, useState } from "react";
import { Edit3, PackagePlus, Save, Search, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { adminApi } from "@/lib/admin-store";
import { formatCurrency } from "@/lib/utils";

const emptyForm = {
  name: "",
  sku: "",
  brandId: "",
  categoryId: "",
  supplierId: "",
  imagePath: "",
  shortDescription: "",
  overview: "",
  unit: "PCS",
  moq: 1,
  mrp: "",
  sellingPrice: "",
  gstRate: 18,
  stockQuantity: 0,
  reorderLevel: 0,
  isActive: true,
  isBulkEligible: true,
  tags: "",
  features: "",
  specifications: ""
};

function AdminProductsClient() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ categoryId: "", brandId: "", supplierId: "", stockStatus: "", isActive: "" });
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    queueMicrotask(loadLookups);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadProducts();
    }, 250);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters]);

  async function loadLookups() {
    try {
      const [categoryData, brandData, supplierData] = await Promise.all([
        adminApi.categories(),
        adminApi.brands(),
        adminApi.suppliers()
      ]);
      setCategories(categoryData);
      setBrands(brandData);
      setSuppliers(supplierData);
      setForm((current) => ({
        ...current,
        categoryId: current.categoryId || categoryData[0]?.id || "",
        brandId: current.brandId || brandData[0]?.id || "",
        supplierId: current.supplierId || supplierData[0]?.id || ""
      }));
      await loadProducts();
    } catch {
      setError("Unable to load product form data. Check the admin session or API connection.");
    }
  }

  async function loadProducts() {
    setError("");
    try {
      setProducts(await adminApi.products({ search, ...filters }));
    } catch {
      setError("Unable to load products. Please login as admin and check API connection.");
    }
  }

  function editProduct(product) {
    setEditing(product);
    setForm({
      name: product.name ?? "",
      sku: product.sku ?? "",
      brandId: product.brandId ?? "",
      categoryId: product.categoryId ?? "",
      supplierId: product.supplierId ?? "",
      imagePath: product.imagePath ?? "",
      shortDescription: product.shortDescription ?? "",
      overview: product.overview ?? "",
      unit: product.unit ?? "PCS",
      moq: product.moq ?? 1,
      mrp: product.mrp ?? "",
      sellingPrice: product.sellingPrice ?? "",
      gstRate: product.gstRate ?? 18,
      stockQuantity: product.currentStock ?? 0,
      reorderLevel: product.reorderLevel ?? 0,
      isActive: product.isActive ?? true,
      isBulkEligible: product.isBulkEligible ?? true,
      tags: Array.isArray(product.tags) ? product.tags.join(", ") : "",
      features: Array.isArray(product.features) ? product.features.join("\n") : "",
      specifications: Array.isArray(product.specifications)
        ? product.specifications.map((item) => `${item.label ?? ""}: ${item.value ?? ""}`).join("\n")
        : ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditing(null);
    setForm({
      ...emptyForm,
      brandId: brands[0]?.id ?? "",
      categoryId: categories[0]?.id ?? "",
      supplierId: suppliers[0]?.id ?? ""
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const payload = buildPayload(form);
    const missing = validatePayload(payload);
    if (missing) {
      setError(missing);
      return;
    }

    try {
      if (editing) {
        await adminApi.updateProduct(editing.id, payload);
        setMessage("Product updated and saved to database.");
      } else {
        await adminApi.createProduct(payload);
        setMessage("Product added and saved to database.");
      }
      resetForm();
      await loadProducts();
    } catch (requestError) {
      setError(requestError.message || "Product save failed.");
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete ${product.name}? It will be hidden from user side.`)) {
      return;
    }
    try {
      await adminApi.deleteProduct(product.id);
      setMessage("Product hidden from user side.");
      await loadProducts();
    } catch {
      setError("Could not remove this product. Please try again.");
    }
  }

  async function adjustStock(product, quantity) {
    const value = Number(quantity);
    if (!Number.isFinite(value) || value < 0) {
      setError("Stock must be a valid number.");
      return;
    }
    try {
      await adminApi.setStock(product.id, {
        quantity: value,
        reorderLevel: product.reorderLevel ?? 0,
        reason: "Quick admin stock update"
      });
      setMessage("Stock updated successfully.");
      await loadProducts();
    } catch {
      setError("Could not update stock. Please try again.");
    }
  }

  const statusOptions = useMemo(() => ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK", "MADE_TO_ORDER"], []);

  return (
    <div className="grid gap-6">
      <section className="table-panel rounded-[2rem] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-[var(--primary-deep)]">Product Management</h1>
            <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
              Add, edit, search, delete, and control stock from the connected database.
            </p>
          </div>
          <button type="button" onClick={resetForm} className="inline-flex items-center gap-2 rounded-[0.35rem] bg-black px-4 py-3 text-sm font-bold text-white">
            <PackagePlus className="h-4 w-4" />
            New Product
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 rounded-[1rem] border border-[var(--border)] bg-white p-5">
          <h2 className="text-xl font-black text-black">{editing ? "Edit product" : "Add product"}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Input label="Product name" value={form.name} required onChange={(value) => setForm({ ...form, name: value })} />
            <Input label="SKU / code" value={form.sku} required onChange={(value) => setForm({ ...form, sku: value })} />
            <Input label="Image path" value={form.imagePath} placeholder="/products/item.png" onChange={(value) => setForm({ ...form, imagePath: value })} />
            <Select label="Brand" value={form.brandId} options={brands.map((item) => [item.id, item.name])} required onChange={(value) => setForm({ ...form, brandId: value })} />
            <Select label="Category" value={form.categoryId} options={categories.map((item) => [item.id, item.name])} required onChange={(value) => setForm({ ...form, categoryId: value })} />
            <Select label="Supplier" value={form.supplierId} options={[["", "No supplier"], ...suppliers.map((item) => [item.id, item.name])]} onChange={(value) => setForm({ ...form, supplierId: value })} />
            <Input label="Unit type" value={form.unit} required onChange={(value) => setForm({ ...form, unit: value })} />
            <Input label="MOQ" type="number" value={form.moq} required onChange={(value) => setForm({ ...form, moq: value })} />
            <Input label="GST %" type="number" value={form.gstRate} onChange={(value) => setForm({ ...form, gstRate: value })} />
            <Input label="MRP" type="number" value={form.mrp} onChange={(value) => setForm({ ...form, mrp: value })} />
            <Input label="Selling price" type="number" value={form.sellingPrice} onChange={(value) => setForm({ ...form, sellingPrice: value })} />
            <Input label="Stock quantity" type="number" value={form.stockQuantity} required onChange={(value) => setForm({ ...form, stockQuantity: value })} />
            <Input label="Low stock alert" type="number" value={form.reorderLevel} onChange={(value) => setForm({ ...form, reorderLevel: value })} />
            <Select label="Product status" value={String(form.isActive)} options={[["true", "Active"], ["false", "Inactive"]]} onChange={(value) => setForm({ ...form, isActive: value === "true" })} />
            <Select label="Bulk order allowed" value={String(form.isBulkEligible)} options={[["true", "Yes"], ["false", "No"]]} onChange={(value) => setForm({ ...form, isBulkEligible: value === "true" })} />
          </div>
          <Textarea label="Short description" value={form.shortDescription} required onChange={(value) => setForm({ ...form, shortDescription: value })} />
          <Textarea label="Product details / usage information" value={form.overview} required onChange={(value) => setForm({ ...form, overview: value })} />
          <div className="grid gap-4 md:grid-cols-3">
            <Textarea label="Tags / size / variant labels" value={form.tags} onChange={(value) => setForm({ ...form, tags: value })} />
            <Textarea label="Features" value={form.features} onChange={(value) => setForm({ ...form, features: value })} />
            <Textarea label="Specifications (Label: Value)" value={form.specifications} onChange={(value) => setForm({ ...form, specifications: value })} />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="inline-flex items-center gap-2 rounded-[0.35rem] bg-[var(--accent)] px-5 py-3 text-sm font-bold text-black">
              <Save className="h-4 w-4" />
              {editing ? "Update Product" : "Save Product"}
            </button>
            {editing ? <button type="button" onClick={resetForm} className="rounded-[0.35rem] border border-black/10 px-5 py-3 text-sm font-bold">Cancel Edit</button> : null}
          </div>
          {message ? <p className="text-sm font-semibold text-emerald-700">{message}</p> : null}
          {error ? <p className="text-sm font-semibold text-rose-700">{error}</p> : null}
        </form>
      </section>

      <section className="table-panel rounded-[2rem] p-6">
        <div className="grid gap-3 lg:grid-cols-[1.2fr_repeat(4,1fr)]">
          <label className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-[var(--muted)]" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, SKU, brand, category, supplier..." className={inputClassName + " pl-10"} />
          </label>
          <FilterSelect value={filters.categoryId} options={categories} label="All categories" onChange={(value) => setFilters({ ...filters, categoryId: value })} />
          <FilterSelect value={filters.brandId} options={brands} label="All brands" onChange={(value) => setFilters({ ...filters, brandId: value })} />
          <FilterSelect value={filters.supplierId} options={suppliers} label="All suppliers" onChange={(value) => setFilters({ ...filters, supplierId: value })} />
          <select value={filters.stockStatus} onChange={(event) => setFilters({ ...filters, stockStatus: event.target.value })} className={inputClassName}>
            <option value="">All stock</option>
            {statusOptions.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
          </select>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full border-separate border-spacing-y-3">
            <thead>
              <tr>{["Product", "SKU", "Brand", "Category", "Supplier", "Price/RFQ", "Stock", "Status", "Actions"].map((column) => <th key={column} className="px-3 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{column}</th>)}</tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr><td colSpan={9} className="rounded-[1rem] border border-[var(--border)] bg-white px-4 py-8 text-sm text-[var(--muted)]">No product found.</td></tr>
              ) : products.map((product) => (
                <tr key={product.id} className="bg-white shadow-[0_12px_24px_rgba(11,61,145,0.06)]">
                  <td className={cellClass}><div className="font-bold text-black">{product.name}</div><div className="text-xs text-[var(--muted)]">{product.shortDescription}</div></td>
                  <td className={cellClass}>{product.sku}</td>
                  <td className={cellClass}>{product.brand?.name}</td>
                  <td className={cellClass}>{product.category?.name}</td>
                  <td className={cellClass}>{product.supplier?.name ?? "Not linked"}</td>
                  <td className={cellClass}>{product.sellingPrice ? formatCurrency(product.sellingPrice) : "RFQ"}</td>
                  <td className={cellClass}>
                    <input
                      type="number"
                      min="0"
                      defaultValue={product.currentStock}
                      onBlur={(event) => Number(event.target.value) !== product.currentStock ? adjustStock(product, event.target.value) : null}
                      className="w-24 rounded-[0.35rem] border border-black/10 px-2 py-2 text-sm"
                    />
                    <div className="mt-1 text-xs text-[var(--muted)]">Alert {product.reorderLevel}</div>
                  </td>
                  <td className={cellClass}><StatusBadge value={(product.effectiveStockStatus ?? product.stockStatus).replace(/_/g, " ")} /></td>
                  <td className={cellClass}>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => editProduct(product)} className="rounded-[0.35rem] border border-black/10 p-2" aria-label="Edit product"><Edit3 className="h-4 w-4" /></button>
                      <button type="button" onClick={() => deleteProduct(product)} className="rounded-[0.35rem] border border-rose-200 p-2 text-rose-600" aria-label="Delete product"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function buildPayload(form) {
  return {
    ...form,
    moq: Number(form.moq) || 1,
    gstRate: Number(form.gstRate) || 0,
    stockQuantity: Number(form.stockQuantity) || 0,
    reorderLevel: Number(form.reorderLevel) || 0,
    mrp: form.mrp === "" ? undefined : Number(form.mrp),
    sellingPrice: form.sellingPrice === "" ? undefined : Number(form.sellingPrice),
    tags: form.tags,
    features: splitLines(form.features),
    specifications: parseSpecifications(form.specifications),
    industries: [],
    useCases: [],
    documents: [],
    variants: form.sellingPrice === "" ? [{ label: form.unit, priceType: "rfq", price: null }] : [{ label: form.unit, price: Number(form.sellingPrice), gstRate: Number(form.gstRate) || 18 }]
  };
}

function validatePayload(payload) {
  if (!payload.name) return "Product name is required.";
  if (!payload.sku) return "Product SKU is required.";
  if (!payload.brandId) return "Brand is required.";
  if (!payload.categoryId) return "Category is required.";
  if (!payload.shortDescription || !payload.overview) return "Product details are required.";
  if (!Number.isFinite(payload.stockQuantity) || payload.stockQuantity < 0) return "Stock must only accept valid numbers.";
  if (payload.mrp !== undefined && (!Number.isFinite(payload.mrp) || payload.mrp < 0)) return "MRP must be a valid number.";
  if (payload.sellingPrice !== undefined && (!Number.isFinite(payload.sellingPrice) || payload.sellingPrice < 0)) return "Selling price must be a valid number.";
  return "";
}

function splitLines(value) {
  return String(value || "").split("\n").map((item) => item.trim()).filter(Boolean);
}

function parseSpecifications(value) {
  return splitLines(value).map((line) => {
    const [label, ...rest] = line.split(":");
    return { label: label.trim(), value: rest.join(":").trim() || label.trim() };
  });
}

function Input({ label, value, onChange, type = "text", required = false, placeholder = "" }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">{label}</span>
      <input type={type} value={value} required={required} placeholder={placeholder} min={type === "number" ? "0" : undefined} onChange={(event) => onChange(event.target.value)} className={inputClassName} />
    </label>
  );
}

function Select({ label, value, onChange, options, required = false }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">{label}</span>
      <select value={value} required={required} onChange={(event) => onChange(event.target.value)} className={inputClassName}>
        {options.map(([id, name]) => <option key={id || name} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function Textarea({ label, value, onChange, required = false }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">{label}</span>
      <textarea value={value} required={required} onChange={(event) => onChange(event.target.value)} className={inputClassName + " min-h-24"} />
    </label>
  );
}

function FilterSelect({ value, options, label, onChange }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClassName}>
      <option value="">{label}</option>
      {options.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
  );
}

const inputClassName = "w-full rounded-[0.35rem] border border-black/10 bg-white px-3 py-3 text-sm outline-none focus:border-black";
const cellClass = "border-y border-[var(--border)] px-3 py-4 text-sm first:rounded-l-[1rem] first:border-l last:rounded-r-[1rem] last:border-r";

export {
  AdminProductsClient
};
