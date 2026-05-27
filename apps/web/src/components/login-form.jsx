"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import { saveAuthCookies } from "@/lib/customer-store";
import { useToast } from "@/components/toast-provider";

function LoginForm() {
  const toast = useToast();
  const [message, setMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage(null);
    setIsSubmitting(true);

    const form = new FormData(event.currentTarget);
    const email = form.get("email")?.toString() ?? "";
    const password = form.get("password")?.toString() ?? "";

    try {
      const response = await fetch(apiUrl("/auth/login"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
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
      toast.show("Login successful.", "success");
      window.location.href = next || (isAdmin ? "/admin" : "/account");
      return;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Login failed. Please try again.";
      setMessage(errorMessage);
      toast.show(errorMessage, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="section-frame rounded-[1.7rem] p-6 sm:p-8">
      <div className="grid gap-4 md:grid-cols-2">
        <label>
          <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">Email</span>
          <input name="email" required type="email" className={inputClass} placeholder="accounts@company.com" />
        </label>
        <label>
          <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">Password</span>
          <input name="password" required type="password" className={inputClass} placeholder="Your password" />
        </label>
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-[0.95rem] bg-[var(--primary)] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
      >
        <LogIn className="h-4 w-4" />
        {isSubmitting ? "Logging in" : "Login"}
      </button>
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

const inputClass = "w-full rounded-[0.95rem] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--primary)]";

export {
  LoginForm
};
