"use client";

import { apiUrl } from "@/lib/api-url";

const guestCartKey = "bhavy_guest_cart";

function notifyStoreUpdated() {
  window.dispatchEvent(new Event("bhavy-store-updated"));
}

function saveAuthCookies({ accessToken, refreshToken }) {
  void accessToken;
  void refreshToken;
  notifyStoreUpdated();
}

function clearAuthCookies() {
  document.cookie = "bhavy_access_token=; Path=/; Max-Age=0; SameSite=Lax";
  document.cookie = "bhavy_refresh_token=; Path=/; Max-Age=0; SameSite=Lax";
  notifyStoreUpdated();
}

async function apiRequest(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {})
    }
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => "");
    let message = responseText;
    try {
      const parsed = JSON.parse(responseText);
      message = Array.isArray(parsed.message) ? parsed.message.join(" ") : parsed.message ?? responseText;
    } catch {
      // Keep the raw response text when the API did not return JSON.
    }
    throw new Error(message || `API request failed: ${path}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

async function getCurrentUser() {
  try {
    return await apiRequest("/account/me");
  } catch {
    return null;
  }
}

async function saveCurrentUser(user) {
  const updated = await apiRequest("/account/me/mobile", {
    method: "PATCH",
    body: JSON.stringify({ phone: user.phone })
  });
  notifyStoreUpdated();
  return updated;
}

async function getAddresses() {
  return apiRequest("/account/addresses");
}

async function addAddress(address) {
  const saved = await apiRequest("/account/addresses", {
    method: "POST",
    body: JSON.stringify(address)
  });
  notifyStoreUpdated();
  return saved;
}

async function updateAddress(id, address) {
  const saved = await apiRequest(`/account/addresses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(address)
  });
  notifyStoreUpdated();
  return saved;
}

async function deleteAddress(id) {
  const saved = await apiRequest(`/account/addresses/${id}`, { method: "DELETE" });
  notifyStoreUpdated();
  return saved;
}

async function setDefaultAddress(id, billing, shipping) {
  const saved = await apiRequest(`/account/addresses/${id}/default`, {
    method: "PATCH",
    body: JSON.stringify({ billing, shipping })
  });
  notifyStoreUpdated();
  return saved;
}

async function logoutCustomer() {
  try {
    await fetch(apiUrl("/auth/logout"), {
      method: "POST",
      credentials: "include"
    });
  } catch {
    // Local cookie cleanup below still keeps the UI responsive if the API is down.
  }
  clearAuthCookies();
}

async function isLoggedIn() {
  return Boolean(await getCurrentUser());
}

async function getCartItems() {
  if (!(await getCurrentUser())) {
    return getGuestCartItems();
  }

  try {
    return await apiRequest("/cart");
  } catch {
    return [];
  }
}

async function saveCartItems() {
  throw new Error("Cart is stored in the database. Use addCartItem/removeCartItem/clearCart.");
}

async function addCartItem(item) {
  if (!(await getCurrentUser())) {
    const saved = addGuestCartItem(item);
    notifyStoreUpdated();
    return saved;
  }

  const saved = await apiRequest("/cart", {
    method: "POST",
    body: JSON.stringify(item)
  });
  notifyStoreUpdated();
  return saved;
}

async function removeCartItem(id) {
  if (!(await getCurrentUser())) {
    const cart = getGuestCartItems().filter((item) => item.id !== id);
    setGuestCartItems(cart);
    notifyStoreUpdated();
    return cart;
  }

  const cart = await apiRequest(`/cart/${id}`, { method: "DELETE" });
  notifyStoreUpdated();
  return cart;
}

async function updateCartItemQuantity(id, quantity) {
  const safeQuantity = Math.max(1, Number(quantity) || 1);

  if (!(await getCurrentUser())) {
    const cart = getGuestCartItems().map((item) =>
      item.id === id ? { ...item, quantity: safeQuantity } : item
    );
    setGuestCartItems(cart);
    notifyStoreUpdated();
    return cart;
  }

  const cart = await getCartItems();
  const existing = cart.find((item) => item.id === id);
  if (!existing) {
    return cart;
  }

  await apiRequest(`/cart/${id}`, { method: "DELETE" });
  await apiRequest("/cart", {
    method: "POST",
    body: JSON.stringify({
      productId: existing.productId,
      productName: existing.productName,
      productImage: existing.productImage,
      brand: existing.brand,
      brandSlug: existing.brandSlug,
      categorySlug: existing.categorySlug,
      categoryName: existing.categoryName,
      productSlug: existing.productSlug,
      variantId: existing.variantId,
      variantLabel: existing.variantLabel,
      packLabel: existing.packLabel,
      size: existing.size,
      fragrance: existing.fragrance,
      sku: existing.sku,
      quantity: safeQuantity,
      unitPrice: existing.unitPrice,
      gstRate: existing.gstRate
    })
  });
  notifyStoreUpdated();
  return getCartItems();
}

async function clearCart() {
  if (!(await getCurrentUser())) {
    setGuestCartItems([]);
    notifyStoreUpdated();
    return [];
  }

  const cart = await apiRequest("/cart", { method: "DELETE" });
  notifyStoreUpdated();
  return cart;
}

async function getWishlistItems() {
  try {
    const items = await apiRequest("/wishlist");
    return items.map((item) => item.productSlug);
  } catch {
    return [];
  }
}

async function toggleWishlistItem(productSlug) {
  const items = await apiRequest("/wishlist/toggle", {
    method: "POST",
    body: JSON.stringify({ productSlug })
  });
  notifyStoreUpdated();
  return items.map((item) => item.productSlug);
}

async function getOrders() {
  try {
    return await apiRequest("/orders");
  } catch {
    return [];
  }
}

async function addOrder(order) {
  const currentUser = await getCurrentUser();
  const saved = await apiRequest(currentUser ? "/orders" : "/orders/guest", {
    method: "POST",
    body: JSON.stringify(order)
  });
  await clearCart();
  notifyStoreUpdated();
  return saved;
}

function getGuestCartItems() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const items = JSON.parse(window.localStorage.getItem(guestCartKey) ?? "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function setGuestCartItems(items) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(guestCartKey, JSON.stringify(items));
  }
}

function addGuestCartItem(item) {
  const cart = getGuestCartItems();
  const cartKey = [
    item.productSlug,
    item.variantId ?? "",
    item.fragrance ?? "",
    item.size ?? item.variantLabel ?? ""
  ].join("|");
  const existing = cart.find((entry) => entry.cartKey === cartKey);

  if (existing) {
    existing.quantity += item.quantity;
    setGuestCartItems(cart);
    return existing;
  }

  const saved = {
    id: crypto.randomUUID(),
    cartKey,
    ...item,
    createdAt: new Date().toISOString()
  };
  cart.unshift(saved);
  setGuestCartItems(cart);
  return saved;
}

async function getInquiries() {
  try {
    return await apiRequest("/account/inquiries");
  } catch {
    return [];
  }
}

async function addInquiry(inquiry) {
  const saved = await apiRequest("/account/inquiries", {
    method: "POST",
    body: JSON.stringify(inquiry)
  });
  notifyStoreUpdated();
  return saved;
}

async function getBulkOrders() {
  try {
    return await apiRequest("/account/bulk-orders");
  } catch {
    return [];
  }
}

async function addBulkOrder(order) {
  const saved = await apiRequest("/account/bulk-orders", {
    method: "POST",
    body: JSON.stringify(order)
  });
  notifyStoreUpdated();
  return saved;
}

export {
  addBulkOrder,
  addAddress,
  addCartItem,
  addInquiry,
  addOrder,
  clearCart,
  getBulkOrders,
  getAddresses,
  getCartItems,
  getCurrentUser,
  getInquiries,
  getOrders,
  getWishlistItems,
  isLoggedIn,
  logoutCustomer,
  deleteAddress,
  removeCartItem,
  saveAuthCookies,
  saveCartItems,
  saveCurrentUser,
  setDefaultAddress,
  toggleWishlistItem,
  updateAddress,
  updateCartItemQuantity
};
