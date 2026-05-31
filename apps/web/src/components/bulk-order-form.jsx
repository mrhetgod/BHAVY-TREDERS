"use client";

import { useMemo, useState } from "react";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Send } from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import { products as staticProducts } from "@/lib/site-data";
import { normalizeApiProduct } from "@/lib/product-api-normalizer";
import { useToast } from "@/components/toast-provider";
import { TurnstileField, validateTurnstileBeforeSubmit } from "@/components/turnstile-field";

function BulkOrderForm() {
  const toast = useToast();
  const searchParams = useSearchParams();
  const initialProduct = searchParams.get("product") ?? staticProducts[0]?.slug ?? "";
  const [productId, setProductId] = useState(initialProduct);
  const [productOptions, setProductOptions] = useState(staticProducts);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeKey, setChallengeKey] = useState(0);
  const product = useMemo(() => productOptions.find((item) => item.slug === productId || item.id === productId), [productId, productOptions]);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const response = await fetch(apiUrl("/public/products"), {
          cache: "no-store"
        });
        if (!response.ok) return;

        const apiProducts = await response.json();
        if (!active || !Array.isArray(apiProducts)) return;

        const normalizedProducts = apiProducts.map(normalizeApiProduct);
        setProductOptions(normalizedProducts);
        if (!normalizedProducts.some((item) => item.slug === productId || item.id === productId)) {
          setProductId(normalizedProducts[0]?.slug ?? "");
        }
      } catch {
        if (active) {
          setProductOptions(staticProducts);
        }
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [productId]);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    const requestedQuantity = Number(form.requestedQuantity);

    if (!requestedQuantity || requestedQuantity < 1) {
      setError("Requested quantity must be a valid number.");
      toast.show("Enter a valid requested quantity.", "error");
      return;
    }
    const turnstileCheck = validateTurnstileBeforeSubmit(turnstileToken);
    if (!turnstileCheck.ok) {
      setError(turnstileCheck.message);
      toast.show(turnstileCheck.message, "error");
      return;
    }

    const response = await fetch(apiUrl("/public/bulk-orders"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId,
        requestedQuantity,
        customerName: form.customerName,
        phone: form.phone,
        email: form.email,
        companyName: form.companyName,
        deliveryLocation: form.deliveryLocation,
        message: form.message,
        preferredDeliveryTime: form.preferredDeliveryTime,
        turnstileToken: turnstileToken || undefined
      })
    });

    if (!response.ok) {
      setError("Bulk order request could not be saved. Check required fields.");
      toast.show("Bulk order request could not be saved.", "error");
      setTurnstileToken("");
      setChallengeKey((value) => value + 1);
      return;
    }

    event.currentTarget.reset();
    setMessage("Bulk order request saved as Pending. Admin can approve, reject, or process it manually.");
    toast.show("Bulk order request submitted.", "success");
    setTurnstileToken("");
    setChallengeKey((value) => value + 1);
  }

  return (
    <form onSubmit={submit} className="section-frame rounded-[0.35rem] p-6 sm:p-8">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="md:col-span-2">
          <span className={labelClass}>Product</span>
          <select value={productId} onChange={(event) => setProductId(event.target.value)} className={inputClass}>
            {productOptions.map((item) => <option key={item.slug} value={item.slug}>{item.name} | {item.sku}</option>)}
          </select>
          {product ? <p className="mt-2 text-xs text-[var(--muted)]">Current product: {product.name}. Bulk order is allowed even if normal stock is low or zero.</p> : null}
        </label>
        <Input name="requestedQuantity" label="Requested quantity" type="number" required />
        <Input name="customerName" label="Customer name" required />
        <Input name="phone" label="Mobile number" required />
        <Input name="email" label="Email" type="email" />
        <Input name="companyName" label="Company name" />
        <Input name="deliveryLocation" label="Delivery location" required />
        <Input name="preferredDeliveryTime" label="Preferred delivery time" />
        <label className="md:col-span-2">
          <span className={labelClass}>Requirement note</span>
          <textarea name="message" className={inputClass + " min-h-28"} placeholder="Share pack size, delivery schedule, or approval notes." />
        </label>
      </div>
      <div className="mt-6">
        <TurnstileField key={challengeKey} action="bulk-order" onToken={setTurnstileToken} />
      </div>
      <button type="submit" className="mt-6 inline-flex items-center gap-2 rounded-[0.35rem] bg-[var(--accent)] px-5 py-3 text-sm font-bold text-black">
        <Send className="h-4 w-4" />
        Submit Bulk Request
      </button>
      {message ? <p className="mt-4 text-sm font-semibold text-emerald-700">{message}</p> : null}
      {error ? <p className="mt-4 text-sm font-semibold text-rose-700">{error}</p> : null}
    </form>
  );
}

function Input({ name, label, type = "text", required = false }) {
  return (
    <label>
      <span className={labelClass}>{label}</span>
      <input name={name} type={type} required={required} min={type === "number" ? "1" : undefined} className={inputClass} />
    </label>
  );
}

const labelClass = "mb-2 block text-sm font-semibold text-[var(--foreground)]";
const inputClass = "w-full rounded-[0.35rem] border border-black/15 bg-white px-4 py-3 text-sm outline-none focus:border-black";

export {
  BulkOrderForm
};
