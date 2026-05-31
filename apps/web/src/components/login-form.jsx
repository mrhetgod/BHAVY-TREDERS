"use client";

import { useState } from "react";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import { saveAuthCookies } from "@/lib/customer-store";
import { SecurityPasskeyCard } from "@/components/security-passkey-card";
import { useToast } from "@/components/toast-provider";

const requestTimeoutMs = 15000;

function LoginForm() {
  const toast = useToast();
  const [message, setMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oneTimePasskey, setOneTimePasskey] = useState(null);
  const [redirectPath, setRedirectPath] = useState("/account");

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage(null);
    setIsSubmitting(true);

    const form = new FormData(event.currentTarget);
    const email = form.get("email")?.toString() ?? "";
    const mobile = form.get("mobile")?.toString() ?? "";
    const password = form.get("password")?.toString() ?? "";
    const passkey = form.get("passkey")?.toString() ?? "";

    try {
      const response = await fetchWithTimeout(apiUrl("/auth/login"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, mobile, password, passkey: passkey || undefined })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const responseMessage = Array.isArray(data.message) ? data.message.join(" ") : data.message;
        throw new Error(responseMessage || "Login failed. Please check your email and password.");
      }

      saveAuthCookies(data);
      const params = new URLSearchParams(window.location.search);
      const next = safeInternalPath(params.get("next"));
      const isAdmin = ["ADMIN", "SUPER_ADMIN", "SALES_EXECUTIVE"].includes(data.user?.role);
      const targetPath = next || (isAdmin ? "/admin" : "/account");
      setRedirectPath(targetPath);
      toast.show("Login successful.", "success");
      if (data.passkey && data.showPasskeyOnce) {
        setOneTimePasskey(data.passkey);
        return;
      }
      window.location.href = targetPath;
      return;
    } catch (error) {
      const errorMessage = getSafeErrorMessage(error, "Login failed. Please try again.");
      setMessage(errorMessage);
      toast.show(errorMessage, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (oneTimePasskey) {
    return (
      <SecurityPasskeyCard
        passkey={oneTimePasskey}
        description="Your account did not have a security passkey yet, so we created one during this login. Copy and save it safely. You will need email, mobile number, password, and this passkey from the next login onward."
        continueLabel="I Saved It, Continue"
        onContinue={() => {
          window.location.href = redirectPath;
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="section-frame rounded-[1.7rem] p-6 sm:p-8">
      <div className="mb-5 rounded-[1.2rem] bg-[var(--surface-soft)] p-4 text-sm leading-6 text-[var(--muted)]">
        Enter your registered email, mobile number, password, and security passkey. Existing older accounts without a passkey can leave the passkey blank once to create and save one.
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label>
          <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">Email</span>
          <input name="email" required type="email" className={inputClass} placeholder="accounts@company.com" />
        </label>
        <label>
          <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">Mobile number</span>
          <input name="mobile" required inputMode="tel" className={inputClass} placeholder="9876543210" />
        </label>
        <label>
          <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">Password</span>
          <input name="password" required type="password" className={inputClass} placeholder="Your password" />
        </label>
        <label>
          <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">Security passkey</span>
          <input name="passkey" className={inputClass} placeholder="BT-XXXX-XXXX-XXXX-XXXX" autoComplete="off" />
        </label>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-[0.95rem] bg-[var(--primary)] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          <LogIn className="h-4 w-4" />
          {isSubmitting ? "Logging in" : "Secure Login"}
        </button>
        <Link href="/forgot-password" className="text-sm font-bold text-[var(--primary)]">
          Forgot password?
        </Link>
        <Link href="/lost-passkey" className="text-sm font-bold text-[var(--primary)]">
          Lost passkey?
        </Link>
      </div>
      {message ? <p className="mt-4 text-sm font-semibold text-rose-700">{message}</p> : null}
    </form>
  );
}

function safeInternalPath(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }

  return value;
}

function getSafeErrorMessage(error, fallback) {
  if (error?.name === "AbortError") {
    return "Login request timed out. Please check your connection and try again.";
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), requestTimeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => {
    window.clearTimeout(timeout);
  });
}

const inputClass = "w-full rounded-[0.95rem] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--primary)]";

export {
  LoginForm
};
