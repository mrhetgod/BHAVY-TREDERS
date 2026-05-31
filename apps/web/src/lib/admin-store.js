"use client";

import { apiUrl } from "@/lib/api-url";

async function adminRequest(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {})
    }
  });

  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(message || `Admin API request failed: ${path}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function queryString(params) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, value);
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

const adminApi = {
  dashboard: () => adminRequest("/admin/dashboard"),
  customers: (params = {}) => adminRequest(`/admin/customers${queryString(params)}`),
  products: (params = {}) => adminRequest(`/admin/products${queryString(params)}`),
  createProduct: (body) => adminRequest("/admin/products", { method: "POST", body: JSON.stringify(body) }),
  updateProduct: (id, body) => adminRequest(`/admin/products/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteProduct: (id) => adminRequest(`/admin/products/${id}`, { method: "DELETE" }),
  setStock: (id, body) => adminRequest(`/admin/products/${id}/stock`, { method: "PATCH", body: JSON.stringify(body) }),
  inventory: () => adminRequest("/admin/inventory"),
  categories: () => adminRequest("/admin/categories"),
  createCategory: (body) => adminRequest("/admin/categories", { method: "POST", body: JSON.stringify(body) }),
  updateCategory: (id, body) => adminRequest(`/admin/categories/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteCategory: (id) => adminRequest(`/admin/categories/${id}`, { method: "DELETE" }),
  brands: () => adminRequest("/admin/brands"),
  createBrand: (body) => adminRequest("/admin/brands", { method: "POST", body: JSON.stringify(body) }),
  updateBrand: (id, body) => adminRequest(`/admin/brands/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteBrand: (id) => adminRequest(`/admin/brands/${id}`, { method: "DELETE" }),
  suppliers: () => adminRequest("/admin/suppliers"),
  createSupplier: (body) => adminRequest("/admin/suppliers", { method: "POST", body: JSON.stringify(body) }),
  updateSupplier: (id, body) => adminRequest(`/admin/suppliers/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteSupplier: (id) => adminRequest(`/admin/suppliers/${id}`, { method: "DELETE" }),
  orders: () => adminRequest("/admin/orders"),
  updateOrder: (id, body) => adminRequest(`/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  payments: () => adminRequest("/admin/payments"),
  bulkOrders: () => adminRequest("/admin/bulk-orders"),
  updateBulkOrder: (id, status) => adminRequest(`/admin/bulk-orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  leads: (params = {}) => adminRequest(`/admin/leads${queryString(params)}`),
  notifyRequests: () => adminRequest("/admin/notify-requests"),
  notifications: (params = {}) => adminRequest(`/admin/notifications${queryString(params)}`),
  retryNotification: (id) => adminRequest(`/admin/notifications/${id}/retry`, { method: "POST" }),
  passkeyResetRequests: (params = {}) => adminRequest(`/admin/passkey-reset-requests${queryString(params)}`),
  securityLogs: () => adminRequest("/admin/security-logs"),
  approvePasskeyReset: (requestId, notes) => adminRequest("/admin/passkey-reset/approve", { method: "POST", body: JSON.stringify({ requestId, notes }) }),
  rejectPasskeyReset: (requestId, notes) => adminRequest("/admin/passkey-reset/reject", { method: "POST", body: JSON.stringify({ requestId, notes }) }),
  reports: () => adminRequest("/admin/reports")
};

export {
  adminApi,
  adminRequest
};
