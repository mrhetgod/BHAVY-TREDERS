"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/button-link";
import { addAddress, addOrder, getCartItems, getCurrentUser } from "@/lib/customer-store";
import { products } from "@/lib/site-data";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";
import { TurnstileField, validateTurnstileBeforeSubmit } from "@/components/turnstile-field";

function CheckoutClient({ checkoutSteps, shippingOptions }) {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [checkoutState, setCheckoutState] = useState("idle");
  const [errorMessage, setErrorMessage] = useState(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeKey, setChallengeKey] = useState(0);
  const [selectedBillingId, setSelectedBillingId] = useState("");
  const [selectedShippingId, setSelectedShippingId] = useState("");
  const [sameAsBilling, setSameAsBilling] = useState(false);
  const [showAddressEditor, setShowAddressEditor] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const orderFormRef = useRef(null);

  useEffect(() => {
    queueMicrotask(async () => {
      const currentUser = await getCurrentUser();
      setUser(currentUser ?? {});
      setCartItems(await getCartItems());
    });
  }, [router]);

  const totals = useMemo(() => {
    const subtotal = cartItems.reduce((sum, item) => sum + ((item.unitPrice ?? 0) * item.quantity), 0);
    const gst = cartItems.reduce((sum, item) => {
      const product = products.find((entry) => entry.slug === item.productSlug);
      return sum + Math.round(((item.unitPrice ?? 0) * item.quantity) * ((item.gstRate ?? product?.gstRate ?? 18) / 100));
    }, 0);
    const shipping = 0;
    return { subtotal, gst, shipping, total: subtotal + gst + shipping };
  }, [cartItems]);
  const hasRFQItem = cartItems.some((item) => item.unitPrice === null || item.unitPrice === undefined);
  const addresses = user?.addresses ?? [];
  const defaultShipping = addresses.find((address) => address.isDefaultShipping) ?? addresses[0];
  const defaultBilling = addresses.find((address) => address.isDefaultBilling) ?? addresses[0];
  const billingSelection = selectedBillingId || defaultBilling?.id || "";
  const shippingSelection = sameAsBilling ? billingSelection : selectedShippingId || defaultShipping?.id || "";

  async function saveCheckoutAddress() {
    const form = orderFormRef.current;
    if (!form) return;
    const values = new FormData(form);
    const readValue = (name) => String(values.get(`newAddress_${name}`) ?? "").trim();
    const payload = {
      label: readValue("label"),
      contactName: readValue("contactName"),
      phone: readValue("phone"),
      companyName: readValue("companyName") || undefined,
      gstNumber: readValue("gstNumber") || undefined,
      addressLine1: readValue("addressLine1"),
      addressLine2: readValue("addressLine2") || undefined,
      landmark: readValue("landmark") || undefined,
      city: readValue("city"),
      state: readValue("state"),
      postalCode: readValue("postalCode"),
      country: readValue("country") || "India",
      type: "BOTH",
      isDefaultBilling: addresses.length === 0,
      isDefaultShipping: addresses.length === 0
    };
    if (!payload.label || !payload.contactName || !payload.phone || !payload.addressLine1 || !payload.city || !payload.state || !payload.postalCode) {
      toast.show("Complete the required address fields before saving.", "warning");
      return;
    }
    setIsSavingAddress(true);
    try {
      const saved = await addAddress(payload);
      setUser((current) => ({ ...current, addresses: [...(current.addresses ?? []), saved] }));
      setSelectedShippingId(saved.id);
      if (sameAsBilling || addresses.length === 0) setSelectedBillingId(saved.id);
      setShowAddressEditor(false);
      toast.show("Address added successfully.", "success");
    } catch (error) {
      toast.show(error instanceof Error ? error.message : "Could not save address. Please try again.", "error");
    } finally {
      setIsSavingAddress(false);
    }
  }

  async function placeOrder(event) {
    event.preventDefault();
    setErrorMessage(null);
    if (cartItems.length === 0) {
      router.push("/cart");
      return;
    }
    if (hasRFQItem) {
      router.push("/request-quotation");
      return;
    }

    const formValues = Object.fromEntries(new FormData(event.currentTarget).entries());
    const billingAddressId = formValues.billingAddressId || billingSelection;
    const shippingAddressId = sameAsBilling
      ? billingAddressId
      : formValues.shippingAddressId || shippingSelection;
    const selectedShipping = addresses.find((address) => address.id === shippingAddressId);
    const selectedBilling = addresses.find((address) => address.id === billingAddressId);
    if (user.id && (!selectedShipping || !selectedBilling)) {
      toast.show("Select billing and shipping addresses before placing your order.", "warning");
      return;
    }
    if (!user.id) {
      const turnstileCheck = validateTurnstileBeforeSubmit(turnstileToken);
      if (!turnstileCheck.ok) {
        setErrorMessage(turnstileCheck.message);
        toast.show(turnstileCheck.message, "error");
        return;
      }
    }
    const lineItems = cartItems.map((item) => {
      const product = products.find((entry) => entry.slug === item.productSlug);
      return {
        productId: item.productId ?? item.productSlug,
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        fragrance: item.fragrance,
        size: item.size ?? item.variantLabel,
        packLabel: item.packLabel,
        productImage: item.productImage ?? product?.imagePath,
        sku: item.sku ?? product?.sku,
        description: item.productName ?? product?.name ?? item.productSlug,
        unit: item.size ?? item.variantLabel,
        quantity: item.quantity,
        unitPrice: item.unitPrice ?? 0,
        gstRate: item.gstRate ?? product?.gstRate ?? 18
      };
    });

    setCheckoutState("submitting");
    try {
      const created = await addOrder({
        companyName: formValues.companyName || user.companyName || formValues.fullName || user.fullName,
        contactName: formValues.fullName || user.fullName,
        phone: formValues.phone || user.phone,
        email: formValues.accountsEmail || user.email,
        gstNumber: formValues.gstNumber || user.gstNumber,
        panNumber: formValues.panNumber || user.panNumber,
        shippingAddressId: selectedShipping?.id,
        billingAddressId: selectedBilling?.id,
        addressLine1: selectedShipping?.addressLine1 || formValues.addressLine1,
        addressLine2: selectedShipping?.addressLine2 || formValues.addressLine2,
        city: selectedShipping?.city || formValues.city,
        state: selectedShipping?.state || formValues.state,
        postalCode: selectedShipping?.postalCode || formValues.postalCode,
        billingCompanyName: formValues.billingCompany || user.companyName,
        billingAddressLine1: selectedBilling?.addressLine1 || formValues.billingAddress || formValues.addressLine1,
        billingAddressLine2: selectedBilling?.addressLine2,
        billingCity: selectedBilling?.city || formValues.city,
        billingState: selectedBilling?.state || formValues.state,
        billingPostalCode: selectedBilling?.postalCode || formValues.postalCode,
        paymentMethod: "COD",
        notes: formValues.orderNotes,
        turnstileToken: turnstileToken || undefined,
        lineItems
      });
      toast.show("Order placed successfully.", "success");
      const confirmation = new URLSearchParams();
      if (created?.order?.orderNumber) confirmation.set("order", created.order.orderNumber);
      if (created?.invoice?.invoiceNumber) confirmation.set("invoice", created.invoice.invoiceNumber);
      router.push(`/order-success${confirmation.size ? `?${confirmation.toString()}` : ""}`);
    } catch (error) {
      setCheckoutState("idle");
      setTurnstileToken("");
      setChallengeKey((value) => value + 1);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to place this order. Please review stock and pricing before retrying."
      );
      toast.show(error instanceof Error ? error.message : "Order could not be placed.", "error");
    }
  }

  if (!user) {
    return null;
  }

  return (
    <form ref={orderFormRef} onSubmit={placeOrder} className="flex flex-col gap-6 py-8">
      <section className="section-frame rounded-[0.35rem] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--primary)]">Checkout Process</p>
        <h1 className="mt-2 text-3xl font-black text-black">Confirm order{user.companyName || user.fullName ? ` for ${user.companyName ?? user.fullName}` : ""}</h1>
        <div className="mt-8 grid gap-4 lg:grid-cols-6">
          {checkoutSteps.map((step, index) => (
            <div key={step.id} className="rounded-[0.25rem] border border-black/10 bg-white p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-[0.2rem] bg-black text-sm font-bold text-white">{index + 1}</div>
              <p className="mt-4 text-sm font-bold text-black">{step.label}</p>
              <p className="mt-2 text-xs leading-6 text-[var(--muted)]">{step.note}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        {user.id ? (
          <section className="section-frame rounded-[0.35rem] p-8 xl:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-black text-black">Saved Addresses</h2>
              <button type="button" onClick={() => setShowAddressEditor((value) => !value)} className="rounded-[0.25rem] border border-black/15 bg-white px-4 py-3 text-sm font-bold">
                {showAddressEditor ? "Cancel" : "Add new address"}
              </button>
            </div>
            {addresses.length > 0 ? <div className="mt-5 grid gap-4 md:grid-cols-2">
                <label className="text-sm font-semibold">
                  Billing address
                  <select name="billingAddressId" value={billingSelection} onChange={(event) => {
                    setSelectedBillingId(event.target.value);
                    if (sameAsBilling) setSelectedShippingId(event.target.value);
                  }} className="mt-2 w-full rounded-[0.25rem] border border-black/15 px-4 py-3">
                    {addresses.map((address) => <option key={address.id} value={address.id}>{address.label} - {address.city}, {address.postalCode}</option>)}
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  Shipping address
                  <select name="shippingAddressId" value={shippingSelection} onChange={(event) => setSelectedShippingId(event.target.value)} disabled={sameAsBilling} className="mt-2 w-full rounded-[0.25rem] border border-black/15 px-4 py-3 disabled:bg-black/5">
                    {addresses.map((address) => <option key={address.id} value={address.id}>{address.label} - {address.city}, {address.postalCode}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-3 text-sm font-semibold md:col-span-2">
                  <input type="checkbox" checked={sameAsBilling} onChange={(event) => {
                    setSameAsBilling(event.target.checked);
                    if (event.target.checked) setSelectedShippingId(billingSelection);
                  }} />
                  Use billing address for shipping
                </label>
              </div> : <p className="mt-5 rounded-[0.25rem] border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">Add a complete billing and shipping address to place this order.</p>}
            {showAddressEditor ? <CheckoutAddressEditor onSave={saveCheckoutAddress} isSaving={isSavingAddress} user={user} /> : null}
          </section>
        ) : null}
        <FormPanel
          title="Shipping Address"
          fields={[
            ["companyName", "Company / Institution Name", user.companyName],
            ["fullName", "Contact Person", user.fullName, true],
            ["phone", "Mobile Number", user.phone, true],
            ["addressLine1", "Address Line 1", defaultShipping?.addressLine1 ?? user.addressLine1, true],
            ["city", "City", defaultShipping?.city ?? user.city, true],
            ["state", "State", defaultShipping?.state ?? user.state, true],
            ["postalCode", "Pincode", defaultShipping?.postalCode ?? user.postalCode, true]
          ]}
        />
        <FormPanel
          title="Billing & GST Details"
          fields={[
            ["billingCompany", "Billing Company Name", user.companyName],
            ["gstNumber", "GST Number", user.gstNumber],
            ["billingAddress", "Billing Address", defaultBilling?.addressLine1 ?? user.addressLine1],
            ["purchaseOrder", "Purchase Order Number", ""],
            ["accountsEmail", "Accounts Email", user.email],
            ["panNumber", "PAN (optional)", user.panNumber]
          ]}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="section-frame rounded-[0.35rem] p-8">
          <h2 className="text-2xl font-black text-black">Delivery & Shipping</h2>
          <div className="mt-6 grid gap-4">
            {shippingOptions.map((option, index) => (
              <label key={option.name} className="rounded-[0.25rem] border border-black/10 bg-white p-5">
                <input name="shippingMethod" type="radio" value={option.name} defaultChecked={index === 0} className="mr-3" />
                <span className="text-sm font-bold text-[var(--primary-deep)]">{option.name}</span>
                <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{option.description} | Rs. {option.price}</p>
              </label>
            ))}
          </div>
          <textarea name="orderNotes" className="mt-4 min-h-28 w-full rounded-[0.25rem] border border-black/15 px-4 py-3 text-sm outline-none" placeholder="Order notes or delivery instructions" />
        </section>

        <section className="section-frame rounded-[0.35rem] p-8">
          <h2 className="text-2xl font-black text-black">Payment Method</h2>
          {hasRFQItem ? (
            <p className="mt-4 rounded-[0.35rem] border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
              RFQ Based products cannot be checked out with normal payment. Please submit a quote request.
            </p>
          ) : null}
          <div className="mt-6 grid gap-4">
            <label className="rounded-[0.25rem] border border-black/10 bg-white p-5">
              <input name="paymentMethod" type="radio" value="COD" defaultChecked className="mr-3" />
              <span className="text-sm font-bold text-[var(--primary-deep)]">Cash on Delivery</span>
              <p className="mt-2 text-sm leading-7 text-[var(--muted)]">Payment remains pending until the order is confirmed and delivered.</p>
            </label>
          </div>
          {!user.id ? <div className="mt-6"><TurnstileField key={challengeKey} action="guest-checkout" onToken={setTurnstileToken} /></div> : null}
          <div className="mt-6 rounded-[0.25rem] border border-black/10 bg-white p-5 text-sm">
            <SummaryRow label="Cart items" value={`${cartItems.length}`} />
            <div className="my-4 grid gap-3 border-y border-black/10 py-4">
              {cartItems.map((item) => (
                <div key={item.id ?? `${item.productSlug}-${item.variantLabel}`} className="text-sm leading-6">
                  <p className="font-bold text-black">{item.productName ?? products.find((entry) => entry.slug === item.productSlug)?.name ?? item.productSlug}</p>
                  <p className="text-[var(--muted)]">
                    {item.fragrance ? `Fragrance: ${item.fragrance} | ` : ""}
                    Size: {item.size ?? item.variantLabel} | Qty: {item.quantity}
                  </p>
                </div>
              ))}
            </div>
            <SummaryRow label="Product MRP" value={formatCurrency(totals.subtotal)} />
            <SummaryRow label="GST amount" value={formatCurrency(totals.gst)} />
            <SummaryRow label="Shipping" value={formatCurrency(totals.shipping)} />
            <div className="mt-3 border-t border-black/10 pt-3">
              <SummaryRow label="Final Total Price" value={formatCurrency(totals.total)} highlight />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={checkoutState === "submitting" || Boolean(user.id && addresses.length === 0)} className="rounded-[0.25rem] bg-[var(--accent)] px-4 py-3 text-sm font-bold text-black disabled:cursor-not-allowed disabled:opacity-60">
              {checkoutState === "submitting" ? "Placing order..." : hasRFQItem ? "Request Quote" : "Place Order"}
            </button>
            <ButtonLink href="/cart" variant="secondary" className="rounded-[0.25rem] px-4 py-3">Back to Cart</ButtonLink>
          </div>
          {errorMessage ? <p className="mt-4 rounded-[0.25rem] border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{errorMessage}</p> : null}
        </section>
      </div>
    </form>
  );
}

function CheckoutAddressEditor({ onSave, isSaving, user }) {
  const fields = [
    ["label", "Address label", "Office", true],
    ["contactName", "Contact person", user.fullName, true],
    ["phone", "Mobile number", user.phone, true],
    ["companyName", "Company", user.companyName, false],
    ["gstNumber", "GST number", user.gstNumber, false],
    ["addressLine1", "Address line 1", "", true],
    ["addressLine2", "Address line 2", "", false],
    ["landmark", "Landmark", "", false],
    ["city", "City", "", true],
    ["state", "State", "", true],
    ["postalCode", "Pincode", "", true],
    ["country", "Country", "India", true]
  ];
  return (
    <div className="mt-6 rounded-[0.25rem] border border-black/10 bg-white p-5">
      <h3 className="text-lg font-bold text-black">New checkout address</h3>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {fields.map(([name, label, value, required]) => (
          <label key={name} className="text-sm font-semibold">
            {label}{required ? " *" : ""}
            <input name={`newAddress_${name}`} defaultValue={value ?? ""} className="mt-2 w-full rounded-[0.25rem] border border-black/15 px-4 py-3 text-sm outline-none" />
          </label>
        ))}
      </div>
      <button type="button" onClick={onSave} disabled={isSaving} className="mt-5 rounded-[0.25rem] bg-black px-4 py-3 text-sm font-bold text-white disabled:opacity-60">
        {isSaving ? "Saving address..." : "Save and use address"}
      </button>
    </div>
  );
}

function FormPanel({ title, fields }) {
  return (
    <section className="section-frame rounded-[0.35rem] p-8">
      <h2 className="text-2xl font-black text-black">{title}</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {fields.map(([name, field, value, required]) => (
          <input key={name} name={name} defaultValue={value ?? ""} placeholder={field} required={Boolean(required)} className="rounded-[0.25rem] border border-black/15 px-4 py-3 text-sm outline-none" />
        ))}
      </div>
    </section>
  );
}

function SummaryRow({ label, value, highlight = false }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={highlight ? "font-bold text-black" : "text-[var(--muted)]"}>{label}</span>
      <span className={highlight ? "text-xl font-black text-black" : "font-semibold text-black"}>{value}</span>
    </div>
  );
}

export {
  CheckoutClient
};
