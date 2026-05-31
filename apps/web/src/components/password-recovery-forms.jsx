"use client";

import { useState } from "react";
import Link from "next/link";
import { KeyRound, LoaderCircle, ShieldQuestion } from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import { TurnstileField, validateTurnstileBeforeSubmit } from "@/components/turnstile-field";
import { useToast } from "@/components/toast-provider";

const strongPasswordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const mobilePattern = /^(\+91)?[6-9]\d{9}$/;

function ForgotPasswordForm() {
  const toast = useToast();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeKey, setChallengeKey] = useState(0);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const mobile = values.mobile?.toString() ?? "";
    const newPassword = values.newPassword?.toString() ?? "";
    const confirmNewPassword = values.confirmNewPassword?.toString() ?? "";

    if (!mobilePattern.test(mobile)) {
      toast.show("Enter a valid Indian mobile number.", "error");
      return;
    }
    if (!strongPasswordPattern.test(newPassword)) {
      toast.show("New password must include uppercase, lowercase, number, and special character.", "error");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.show("Passwords do not match.", "error");
      return;
    }
    const turnstileCheck = validateTurnstileBeforeSubmit(turnstileToken);
    if (!turnstileCheck.ok) {
      toast.show(turnstileCheck.message, "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(apiUrl("/auth/forgot-password"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, turnstileToken: turnstileToken || undefined })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message);
      }
      event.currentTarget.reset();
      setTurnstileToken("");
      setChallengeKey((value) => value + 1);
      setMessage(data.message || "Password changed successfully. Please login with your new password and passkey.");
      toast.show("Password changed successfully.", "success");
    } catch (error) {
      setTurnstileToken("");
      setChallengeKey((value) => value + 1);
      toast.show(error.message || "Details could not be verified. Please check and try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="section-frame rounded-[1.7rem] p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="rounded-2xl bg-[var(--surface-soft)] p-3 text-[var(--primary)]">
          <KeyRound className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-[var(--primary-deep)]">Reset password with passkey</h2>
          <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
            No OTP required. For security, password reset requires your saved passkey, registered email, and mobile number. Admin accounts cannot be reset from this user page.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Input name="email" label="Email" type="email" placeholder="accounts@company.com" />
        <Input name="mobile" label="Mobile number" placeholder="9876543210" />
        <Input name="passkey" label="Security passkey" placeholder="BT-XXXX-XXXX-XXXX-XXXX" />
        <Input name="newPassword" label="New password" type="password" placeholder="New strong password" />
        <Input name="confirmNewPassword" label="Confirm new password" type="password" placeholder="Confirm new password" />
      </div>

      <div className="mt-6">
        <TurnstileField key={challengeKey} action="forgot-password" onToken={setTurnstileToken} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isSubmitting} className={buttonClass}>
          {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
          {isSubmitting ? "Verifying..." : "Change Password"}
        </button>
        <Link href="/login" className="text-sm font-bold text-[var(--primary)]">Back to login</Link>
      </div>
      {message ? <p className="mt-4 rounded-[1rem] bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">{message}</p> : null}
    </form>
  );
}

function LostPasskeyForm() {
  const toast = useToast();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeKey, setChallengeKey] = useState(0);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const mobile = values.mobile?.toString() ?? "";
    if (!mobilePattern.test(mobile)) {
      toast.show("Enter a valid Indian mobile number.", "error");
      return;
    }
    const turnstileCheck = validateTurnstileBeforeSubmit(turnstileToken);
    if (!turnstileCheck.ok) {
      toast.show(turnstileCheck.message, "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(apiUrl("/auth/passkey-reset-request"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, turnstileToken: turnstileToken || undefined })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message);
      }
      event.currentTarget.reset();
      setTurnstileToken("");
      setChallengeKey((value) => value + 1);
      setMessage(data.message || "Passkey reset request submitted. Old passkey cannot be recovered.");
      toast.show("Passkey reset request submitted.", "success");
    } catch (error) {
      setTurnstileToken("");
      setChallengeKey((value) => value + 1);
      toast.show(error.message || "Could not submit passkey reset request.", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="section-frame rounded-[1.7rem] p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="rounded-2xl bg-[var(--surface-soft)] p-3 text-[var(--primary)]">
          <ShieldQuestion className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-[var(--primary-deep)]">Lost passkey request</h2>
          <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
            Old passkeys cannot be recovered or shown again. Submit your registered email and mobile number; an admin must approve regeneration before a new passkey is created.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Input name="email" label="Email" type="email" placeholder="accounts@company.com" />
        <Input name="mobile" label="Mobile number" placeholder="9876543210" />
      </div>

      <div className="mt-6">
        <TurnstileField key={challengeKey} action="passkey-reset-request" onToken={setTurnstileToken} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isSubmitting} className={buttonClass}>
          {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
          {isSubmitting ? "Submitting..." : "Submit Request"}
        </button>
        <Link href="/forgot-password" className="text-sm font-bold text-[var(--primary)]">I still have my passkey</Link>
      </div>
      {message ? <p className="mt-4 rounded-[1rem] bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">{message}</p> : null}
    </form>
  );
}

function Input({ name, label, type = "text", placeholder }) {
  return (
    <label>
      <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">{label}</span>
      <input name={name} required type={type} placeholder={placeholder} className={inputClass} autoComplete="off" />
    </label>
  );
}

const inputClass = "w-full rounded-[0.95rem] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--primary)]";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-[0.95rem] bg-[var(--primary)] px-6 py-3 text-sm font-bold text-white disabled:opacity-60";

export {
  ForgotPasswordForm,
  LostPasskeyForm
};
