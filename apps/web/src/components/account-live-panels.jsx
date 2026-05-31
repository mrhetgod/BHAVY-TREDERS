"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { MetricCard } from "@/components/metric-card";
import { ProductVisual } from "@/components/product-visual";
import { StatusBadge } from "@/components/status-badge";
import { apiUrl } from "@/lib/api-url";
import {
  addBulkOrder,
  addAddress,
  addInquiry,
  getBulkOrders,
  getCartItems,
  getCurrentUser,
  getInquiries,
  getOrders,
  getWishlistItems,
  logoutCustomer,
  saveCurrentUser,
  updateAddress,
  deleteAddress,
  setDefaultAddress
} from "@/lib/customer-store";
import { normalizeApiProduct } from "@/lib/product-api-normalizer";
import { products } from "@/lib/site-data";
import { formatCurrency, slugToLabel } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";

function useAccountData() {
  const [data, setData] = useState({
    user: null,
    cart: [],
    orders: [],
    wishlist: [],
    inquiries: [],
    bulkOrders: []
  });

  useEffect(() => {
    async function load() {
      setData({
        user: await getCurrentUser(),
        cart: await getCartItems(),
        orders: await getOrders(),
        wishlist: await getWishlistItems(),
        inquiries: await getInquiries(),
        bulkOrders: await getBulkOrders()
      });
    }

    queueMicrotask(load);
    window.addEventListener("bhavy-store-updated", load);
    return () => window.removeEventListener("bhavy-store-updated", load);
  }, []);

  return data;
}

function AccountOverview() {
  const { user, cart, orders, wishlist, inquiries, bulkOrders } = useAccountData();
  const metrics = [
    { label: "Live orders", value: String(orders.length), note: "Orders placed from checkout" },
    { label: "Cart items", value: String(cart.length), note: "Saved cart after login" },
    { label: "Wishlist", value: String(wishlist.length), note: "Products saved for later" },
    { label: "Inquiries", value: String(inquiries.length + bulkOrders.length), note: "RFQ and bulk requests" }
  ];

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </section>
      <section className="table-panel rounded-[2rem] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">Customer Data</p>
            <h2 className="mt-2 text-2xl font-black text-[var(--primary-deep)]">{user ? `Welcome, ${user.fullName ?? user.email}` : "Login to load account data"}</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/cart" className="rounded-[1rem] bg-[var(--primary)] px-4 py-3 text-sm font-bold text-white">Open Cart</Link>
            <Link href="/account/profile" className="rounded-[1rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-bold text-[var(--primary-deep)]">Profile</Link>
          </div>
        </div>
        <div className="mt-6">
          <DataTable
            columns={["Order ID", "Date", "Amount", "Status", "Payment"]}
            rows={orders.map((order) => [
              order.orderNumber,
              new Date(order.createdAt).toLocaleDateString("en-IN"),
              formatCurrency(Number(order.totalAmount)),
              <StatusBadge key={`${order.id}-status`} value={order.status} />,
              <StatusBadge key={`${order.id}-payment`} value={order.paymentStatus} />
            ])}
            emptyState="No orders yet. Add products to cart and complete checkout to see them here."
          />
        </div>
      </section>
      <WishlistPanel productSlugs={wishlist} />
    </div>
  );
}

function AccountOrdersLive() {
  const { orders } = useAccountData();
  const selectedOrder = orders[0];
  const orderItems = selectedOrder?.lineItems ?? [];

  return (
    <div className="grid gap-6">
      <section className="table-panel rounded-[2rem] p-6">
        <h1 className="text-3xl font-black text-[var(--primary-deep)]">My Orders</h1>
        <div className="mt-6">
          <DataTable
            columns={["Order ID", "Date", "Items", "Amount", "Status", "Payment"]}
            rows={orders.map((order) => [
              order.orderNumber,
              new Date(order.createdAt).toLocaleDateString("en-IN"),
              `${order.lineItems?.length ?? 0} items`,
              formatCurrency(Number(order.totalAmount)),
              <StatusBadge key={`${order.id}-status`} value={order.status} />,
              <StatusBadge key={`${order.id}-payment`} value={order.paymentStatus} />
            ])}
            emptyState="No order history yet."
          />
        </div>
      </section>
      <section className="table-panel rounded-[2rem] p-6">
        <h2 className="text-2xl font-black text-[var(--primary-deep)]">Latest Order Items</h2>
        <OrderItems items={orderItems} />
      </section>
    </div>
  );
}

function AccountProfileLive() {
  const { user } = useAccountData();
  const toast = useToast();
  const [addingAddress, setAddingAddress] = useState(false);

  async function updateMobile(event) {
    event.preventDefault();
    try {
      await saveCurrentUser({ phone: new FormData(event.currentTarget).get("phone") });
      toast.show("Mobile number updated successfully.", "success");
    } catch {
      toast.show("Could not update mobile number. Please try again.", "error");
    }
  }

  if (!user) {
    return <LoginNotice />;
  }

  return (
    <div className="grid gap-6">
      <section className="table-panel rounded-[2rem] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">Profile</p>
        <h1 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">Business account profile</h1>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <ProfileValue label="User ID" value={user.id} />
          <ProfileValue label="Authorized Contact" value={user.fullName} />
          <ProfileValue label="Business Name" value={user.companyName} />
          <ProfileValue label="Email" value={user.email} />
          <ProfileValue label="Email Status" value={user.emailVerifiedAt ? "Verified" : "Verification pending"} />
          <ProfileValue label="GST Number" value={user.gstNumber} />
          <ProfileValue label="Joining Date" value={new Date(user.createdAt).toLocaleDateString("en-IN")} />
          <ProfileValue label="Account Status" value={user.isActive ? "Active" : "Inactive"} />
        </div>
        <form onSubmit={updateMobile} className="mt-6 flex max-w-lg flex-col gap-3 sm:flex-row">
          <input name="phone" defaultValue={user.phone ?? ""} required placeholder="Mobile number" className={`${inputClass} flex-1`} />
          <button type="submit" className="rounded-[0.35rem] bg-black px-4 py-3 text-sm font-bold text-white">Update Mobile</button>
        </form>
        <div className="mt-6">
          <button type="button" onClick={logoutCustomer} className="rounded-[1rem] border border-[var(--border)] bg-white px-4 py-3 text-sm font-bold text-[var(--primary-deep)]">Logout</button>
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total orders" value={String(user.orderSummary?.totalOrders ?? 0)} note="All placed orders" />
        <MetricCard label="Pending orders" value={String(user.orderSummary?.pendingOrders ?? 0)} note="Processing and dispatch pending" />
        <MetricCard label="Completed orders" value={String(user.orderSummary?.completedOrders ?? 0)} note="Delivered orders" />
        <MetricCard label="Cancelled orders" value={String(user.orderSummary?.cancelledOrders ?? 0)} note="Cancelled orders" />
      </section>
      <AccountSecurityPanel user={user} compact />
      <section className="table-panel rounded-[2rem] p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-[var(--primary-deep)]">Saved addresses</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">Defaults are offered first at checkout. Past order addresses remain unchanged.</p>
          </div>
          <button type="button" onClick={() => setAddingAddress((current) => !current)} className="rounded-[0.35rem] bg-black px-4 py-3 text-sm font-bold text-white">
            {addingAddress ? "Cancel" : "Add Address"}
          </button>
        </div>
        {addingAddress ? <AddressEditor onSaved={() => setAddingAddress(false)} toast={toast} /> : null}
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {(user.addresses ?? []).map((address) => <AddressEditor key={address.id} address={address} toast={toast} />)}
        </div>
        {(user.addresses ?? []).length === 0 && !addingAddress ? <p className="mt-6 text-sm text-[var(--muted)]">No saved addresses yet.</p> : null}
      </section>
    </div>
  );
}

function ProfileValue({ label, value }) {
  return (
    <div className="rounded-[0.35rem] border border-black/10 bg-white p-4">
      <p className="text-xs font-semibold uppercase text-[var(--muted)]">{label}</p>
      <p className="mt-2 break-words text-sm font-semibold text-black">{value || "-"}</p>
    </div>
  );
}

function AddressEditor({ address, onSaved, toast }) {
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const payload = {
      ...values,
      gstNumber: values.gstNumber || undefined,
      addressLine2: values.addressLine2 || undefined,
      landmark: values.landmark || undefined,
      companyName: values.companyName || undefined,
      type: values.type || "BOTH",
      isDefaultBilling: Boolean(address?.isDefaultBilling),
      isDefaultShipping: Boolean(address?.isDefaultShipping)
    };
    try {
      if (address) await updateAddress(address.id, payload);
      else await addAddress(payload);
      toast.show(address ? "Address updated successfully." : "Address added successfully.", "success");
      onSaved?.();
    } catch (error) {
      toast.show(error.message || "Could not save address. Please try again.", "error");
    }
  }

  async function remove() {
    try {
      await deleteAddress(address.id);
      toast.show("Address deleted successfully.", "success");
    } catch (error) {
      toast.show(error.message || "Could not delete address.", "error");
    }
  }

  async function setDefault(billing, shipping) {
    try {
      await setDefaultAddress(address.id, billing, shipping);
      toast.show("Default address updated.", "success");
    } catch (error) {
      toast.show(error.message || "Could not update default address.", "error");
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 rounded-[0.35rem] border border-black/10 bg-white p-4">
      <div className="mb-3 flex flex-wrap gap-2 text-xs font-bold">
        {address?.isDefaultBilling ? <span className="bg-black px-2 py-1 text-white">Billing default</span> : null}
        {address?.isDefaultShipping ? <span className="bg-[var(--accent)] px-2 py-1 text-black">Shipping default</span> : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ["label", "Label"],
          ["contactName", "Contact name"],
          ["phone", "Mobile"],
          ["companyName", "Company"],
          ["gstNumber", "GST"],
          ["addressLine1", "Address line 1"],
          ["addressLine2", "Address line 2"],
          ["landmark", "Landmark"],
          ["city", "City"],
          ["state", "State"],
          ["postalCode", "Pincode"],
          ["country", "Country"]
        ].map(([name, placeholder]) => (
          <input key={name} name={name} required={["label", "contactName", "phone", "addressLine1", "city", "state", "postalCode", "country"].includes(name)} defaultValue={address?.[name] ?? (name === "country" ? "India" : "")} placeholder={placeholder} className={inputClass} />
        ))}
        <select name="type" defaultValue={address?.type ?? "BOTH"} className={inputClass}>
          <option value="BOTH">Billing and shipping</option>
          <option value="BILLING">Billing</option>
          <option value="SHIPPING">Shipping</option>
        </select>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="rounded-[0.35rem] bg-black px-4 py-2 text-sm font-bold text-white">Save</button>
        {address ? <button type="button" onClick={() => setDefault(true, false)} className="rounded-[0.35rem] border px-3 py-2 text-sm font-semibold">Default billing</button> : null}
        {address ? <button type="button" onClick={() => setDefault(false, true)} className="rounded-[0.35rem] border px-3 py-2 text-sm font-semibold">Default shipping</button> : null}
        {address && !address.isDefaultBilling && !address.isDefaultShipping ? <button type="button" onClick={remove} className="rounded-[0.35rem] border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700">Delete</button> : null}
      </div>
    </form>
  );
}

function AccountSectionLive({ section }) {
  const { user, cart, wishlist, inquiries, bulkOrders } = useAccountData();

  if (section === "cart") {
    return <DataPanel title="Saved Cart" columns={["Product", "Pack", "Qty"]} rows={cart.map((item) => [slugToLabel(item.productSlug), item.variantLabel, item.quantity])} emptyState="Cart is empty." />;
  }

  if (section === "wishlist") {
    return <WishlistPanel productSlugs={wishlist} />;
  }

  if (section === "bulk-orders") {
    return <AccountBulkOrderPanel records={bulkOrders} user={user} />;
  }

  if (section === "inquiry") {
    return <RequestPanel title="Inquiry" records={inquiries} />;
  }

  if (section === "security") {
    return user ? <AccountSecurityPanel user={user} /> : <LoginNotice />;
  }

  return <DataPanel title={slugToLabel(section)} columns={["Status"]} rows={[]} emptyState="No saved records yet." />;
}

function AccountSecurityPanel({ user, compact = false }) {
  const passkey = user.passkey ?? {};
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">Security</p>
          <h2 className="mt-2 text-2xl font-black text-[var(--primary-deep)]">
            {compact ? "Passkey status" : "Account security"}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            We never show your actual passkey after creation. If it is lost, request a new passkey for admin approval.
          </p>
        </div>
        <Link href="/lost-passkey" className="rounded-[1rem] bg-[var(--primary)] px-4 py-3 text-sm font-bold text-white">
          Request New Passkey
        </Link>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ProfileValue label="Passkey Status" value={passkey.active ? "Active" : "Setup required"} />
        <ProfileValue label="Passkey Created" value={formatDate(passkey.createdAt)} />
        <ProfileValue label="Last Rotated" value={formatDate(passkey.lastRotatedAt)} />
        <ProfileValue label="Last Password Change" value={formatDate(user.lastPasswordChangedAt)} />
      </div>
      {!compact ? (
        <div className="mt-5 rounded-[1rem] bg-[var(--surface-soft)] p-4 text-sm leading-7 text-[var(--muted)]">
          Login requires your email, mobile number, password, and saved passkey. Password recovery for customer accounts also uses this passkey instead of OTP.
        </div>
      ) : null}
    </section>
  );
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString("en-IN") : "-";
}

function RequestPanel({ title, records }) {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const value = Object.fromEntries(new FormData(event.currentTarget).entries());
    setIsSubmitting(true);
    try {
      await addInquiry(value);
      event.currentTarget.reset();
      toast.show(`${title} request submitted.`, "success");
    } catch (error) {
      toast.show(error.message || "Could not submit request. Please try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h1 className="text-3xl font-black text-[var(--primary-deep)]">{title}</h1>
      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 md:grid-cols-3">
        <input name="subject" required placeholder="Product / subject" className={inputClass} />
        <input name="quantity" placeholder="Quantity" className={inputClass} />
        <button type="submit" disabled={isSubmitting} className="rounded-[1rem] bg-[var(--primary)] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{isSubmitting ? "Saving..." : "Save Request"}</button>
        <textarea name="message" placeholder="Details" className={`${inputClass} md:col-span-3 min-h-28`} />
      </form>
      <div className="mt-6">
        <DataTable
          columns={["Subject", "Quantity", "Date"]}
          rows={records.map((item) => [
            item.subject ?? item.context,
            item.quantity ?? item.quantityHint,
            item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN") : "Today"
          ])}
          emptyState={`No ${title.toLowerCase()} records yet.`}
        />
      </div>
    </section>
  );
}

function AccountBulkOrderPanel({ records, user }) {
  const toast = useToast();
  const eligibleProducts = products.filter((product) => product.isBulkEligible !== false);
  const [productOptions, setProductOptions] = useState(eligibleProducts);
  const [productId, setProductId] = useState(eligibleProducts[0]?.slug ?? "");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const response = await fetch(apiUrl("/public/products"), { cache: "no-store" });
        if (!response.ok) return;
        const apiProducts = await response.json();
        const available = Array.isArray(apiProducts)
          ? apiProducts.map(normalizeApiProduct).filter((product) => product.isBulkEligible !== false)
          : [];
        if (!active || available.length === 0) return;
        setProductOptions(available);
        setProductId((current) => (
          available.some((product) => product.id === current || product.slug === current)
            ? current
            : available[0].slug
        ));
      } catch {
        // Keep the bundled product list when the API is unavailable.
      }
    }

    loadProducts();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice("");
    setError("");
    const value = Object.fromEntries(new FormData(event.currentTarget).entries());

    setIsSubmitting(true);
    try {
      await addBulkOrder({
        productId,
        requestedQuantity: Number(value.requestedQuantity),
        phone: value.phone,
        deliveryLocation: value.deliveryLocation,
        preferredDeliveryTime: value.preferredDeliveryTime,
        message: value.message
      });
      event.currentTarget.reset();
      setNotice("Bulk request saved. It can be fulfilled separately from normal stock.");
      toast.show("Bulk request submitted.", "success");
    } catch (submissionError) {
      setError(submissionError.message ?? "Bulk request could not be saved.");
      toast.show("Bulk request could not be saved.", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!user) {
    return <LoginNotice />;
  }

  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h1 className="text-3xl font-black text-[var(--primary-deep)]">Bulk Order</h1>
      <form key={user.id} onSubmit={handleSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
        <select value={productId} onChange={(event) => setProductId(event.target.value)} className={`${inputClass} md:col-span-2`} aria-label="Product">
          {productOptions.map((product) => (
            <option key={product.id ?? product.slug} value={product.id ?? product.slug}>{product.name} | {product.sku}</option>
          ))}
        </select>
        <input name="requestedQuantity" type="number" min="1" required placeholder="Requested quantity" className={inputClass} />
        <input name="phone" defaultValue={user.phone ?? ""} required placeholder="Contact number" className={inputClass} />
        <input name="deliveryLocation" required placeholder="Delivery location" className={inputClass} />
        <input name="preferredDeliveryTime" placeholder="Preferred delivery time" className={inputClass} />
        <textarea name="message" placeholder="Pack size, schedule, or requirement notes" className={`${inputClass} md:col-span-2 min-h-28`} />
        <button type="submit" disabled={isSubmitting} className="rounded-[1rem] bg-[var(--primary)] px-4 py-3 text-sm font-bold text-white disabled:opacity-60 md:col-span-2">{isSubmitting ? "Submitting..." : "Submit Bulk Request"}</button>
      </form>
      {notice ? <p className="mt-4 text-sm font-semibold text-emerald-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-sm font-semibold text-rose-700">{error}</p> : null}
      <div className="mt-6">
        <DataTable
          columns={["Product", "Quantity", "Status", "Date"]}
          rows={records.map((item) => [
            item.product?.name ?? item.productId,
            item.requestedQuantity,
            <StatusBadge key={`${item.id}-status`} value={item.status} />,
            item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN") : "Today"
          ])}
          emptyState="No bulk order requests yet."
        />
      </div>
    </section>
  );
}

function WishlistPanel({ productSlugs }) {
  const wishlistProducts = productSlugs.map((slug) => products.find((product) => product.slug === slug)).filter(Boolean);
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h1 className="text-3xl font-black text-[var(--primary-deep)]">Wishlist</h1>
      {wishlistProducts.length > 0 ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {wishlistProducts.map((product) => (
            <article key={product.slug} className="rounded-[1.8rem] border border-[var(--border)] bg-white p-4">
              <ProductVisual product={product} compact className="min-h-[14rem]" />
              <h3 className="mt-4 text-lg font-bold text-[var(--primary-deep)]">{product.name}</h3>
              <Link href={`/products/${product.slug}`} className="mt-4 inline-flex rounded-[1rem] bg-[var(--primary)] px-4 py-3 text-sm font-bold text-white">View Product</Link>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-[1.5rem] border border-[var(--border)] bg-white p-5 text-sm text-[var(--muted)]">No wishlist products yet.</p>
      )}
    </section>
  );
}

function OrderItems({ items }) {
  if (items.length === 0) {
    return <p className="mt-6 rounded-[1.5rem] border border-[var(--border)] bg-white p-5 text-sm text-[var(--muted)]">No latest order items yet.</p>;
  }

  return (
    <div className="mt-6 grid gap-5">
      {items.map((item, index) => {
        const productSlug = item.productSlug ?? item.productId;
        const product = products.find((entry) => entry.slug === productSlug);
        return product ? (
          <article key={`${productSlug}-${index}`} className="rounded-[1.8rem] border border-[var(--border)] bg-white p-4">
            <div className="grid gap-4 lg:grid-cols-[12rem_1fr_auto] lg:items-center">
              <ProductVisual product={product} compact className="min-h-[10rem]" />
              <div>
                <h3 className="text-lg font-bold text-[var(--primary-deep)]">{product.name}</h3>
                <p className="mt-2 text-sm text-[var(--muted)]">{item.variantLabel ?? item.unit}</p>
                <p className="mt-2 text-sm text-[var(--foreground)]">Quantity: <span className="font-semibold">{item.quantity}</span></p>
              </div>
              <p className="text-lg font-black text-[var(--primary-deep)]">{formatCurrency((item.unitPrice ?? 0) * item.quantity)}</p>
            </div>
          </article>
        ) : null;
      })}
    </div>
  );
}

function DataPanel({ title, columns, rows, emptyState }) {
  return (
    <section className="table-panel rounded-[2rem] p-6">
      <h1 className="text-3xl font-black text-[var(--primary-deep)]">{title}</h1>
      <div className="mt-6">
        <DataTable columns={columns} rows={rows} emptyState={emptyState} />
      </div>
    </section>
  );
}

function LoginNotice() {
  return (
    <section className="section-frame rounded-[2rem] p-6">
      <h1 className="text-3xl font-black text-[var(--primary-deep)]">Login required</h1>
      <Link href="/login" className="mt-4 inline-flex rounded-[1rem] bg-[var(--primary)] px-4 py-3 text-sm font-bold text-white">Login</Link>
    </section>
  );
}

const inputClass = "rounded-[1rem] border border-[var(--border)] px-4 py-3 text-sm outline-none";

export {
  AccountOrdersLive,
  AccountOverview,
  AccountProfileLive,
  AccountSectionLive
};
