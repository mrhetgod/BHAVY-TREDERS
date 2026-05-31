"use client";

import { startTransition, useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, LoaderCircle, UserRoundPlus } from "lucide-react";
import { z } from "zod";
import { apiUrl } from "@/lib/api-url";
import { saveAuthCookies } from "@/lib/customer-store";
import { SecurityPasskeyCard } from "@/components/security-passkey-card";
import { useToast } from "@/components/toast-provider";
import { TurnstileField, validateTurnstileBeforeSubmit } from "@/components/turnstile-field";

const requestTimeoutMs = 15000;

const addressSchema = z.object({
  label: z.string().min(2, "Enter an address label."),
  contactName: z.string().min(2, "Enter contact name."),
  phone: z.string().regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
  companyName: z.string().optional(),
  gstNumber: z.string().optional(),
  addressLine1: z.string().min(4, "Enter address line 1."),
  addressLine2: z.string().optional(),
  landmark: z.string().optional(),
  city: z.string().min(2, "Enter city."),
  state: z.string().min(2, "Enter state."),
  postalCode: z.string().regex(/^\d{6}$/, "Enter a six-digit pincode."),
  country: z.string().min(2, "Enter country.")
});

const schema = z.object({
  fullName: z.string().min(2, "Enter full name."),
  companyName: z.string().optional(),
  email: z.email("Enter a valid email."),
  phone: z.string().regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
  gstNumber: z.string().optional().refine((value) => !value || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value), "Enter a valid GSTIN."),
  panNumber: z.string().optional(),
  password: z.string().regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/,
    "Use 8+ characters with uppercase, lowercase, number, and special character."
  ),
  confirmPassword: z.string().min(8, "Confirm your password."),
  billingAddress: addressSchema,
  sameAsBilling: z.boolean(),
  shippingAddress: z.any().optional()
}).superRefine((data, context) => {
  if (data.password !== data.confirmPassword) {
    context.addIssue({
      code: "custom",
      message: "Passwords do not match.",
      path: ["confirmPassword"]
    });
  }

  if (!data.sameAsBilling) {
    const shippingAddress = addressSchema.safeParse(data.shippingAddress);
    if (!shippingAddress.success) {
      shippingAddress.error.issues.forEach((issue) => {
        context.addIssue({
          ...issue,
          path: ["shippingAddress", ...issue.path]
        });
      });
    }
  }
});

function RegisterForm() {
  const toast = useToast();
  const [pendingEmail, setPendingEmail] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeKey, setChallengeKey] = useState(0);
  const [registrationPasskey, setRegistrationPasskey] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [formState, setFormState] = useState("idle");
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      sameAsBilling: true,
      billingAddress: { label: "Billing", state: "Gujarat", country: "India" },
      shippingAddress: { label: "Shipping", state: "Gujarat", country: "India" }
    }
  });
  const sameAsBilling = useWatch({ control, name: "sameAsBilling" });

  const onSubmit = handleSubmit(async (values) => {
    setFormMessage("");
    setFormState("idle");
    const turnstileCheck = validateTurnstileBeforeSubmit(turnstileToken);
    if (!turnstileCheck.ok) {
      showFormError(turnstileCheck.message);
      return;
    }

    const payload = {
      ...values,
      turnstileToken: turnstileToken || undefined,
      gstNumber: values.gstNumber?.toUpperCase() || undefined,
      billingAddress: {
        ...values.billingAddress,
        contactName: values.billingAddress.contactName || values.fullName,
        phone: values.billingAddress.phone || values.phone,
        companyName: values.billingAddress.companyName || values.companyName,
        gstNumber: values.billingAddress.gstNumber?.toUpperCase() || values.gstNumber?.toUpperCase() || undefined
      },
      shippingAddress: values.sameAsBilling ? undefined : values.shippingAddress
    };
    try {
      const response = await fetchWithTimeout(apiUrl("/auth/register"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message);
      setPendingEmail(values.email);
      setMaskedEmail(data.emailMasked ?? values.email);
      setFormState("success");
      setFormMessage("Verification code sent. Check your email and enter the six-digit code.");
      toast.show("Verification code sent to your email.", "success");
    } catch (error) {
      setChallengeKey((value) => value + 1);
      setTurnstileToken("");
      showFormError(getSafeErrorMessage(error, "Registration could not be started."));
    }
  }, (formErrors) => {
    const message = getFirstFormError(formErrors) ?? "Please complete all required fields and try again.";
    showFormError(message);
  });

  function showFormError(message) {
    setFormState("error");
    setFormMessage(message);
    toast.show(message, "error");
  }

  async function verifyOtp(event) {
    event.preventDefault();
    setVerifying(true);
    try {
      const response = await fetch(apiUrl("/auth/verify-email-otp"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingEmail, otp })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message);
      saveAuthCookies(data);
      if (data.passkey && data.showPasskeyOnce) {
        setRegistrationPasskey(data.passkey);
        toast.show("Email verified. Save your security passkey now.", "success");
        return;
      }
      toast.show("Email verified. Your account is ready.", "success");
      startTransition(() => {
        window.location.href = "/account/profile";
      });
    } catch (error) {
      toast.show(error.message || "Verification code could not be confirmed.", "error");
    } finally {
      setVerifying(false);
    }
  }

  if (registrationPasskey) {
    return (
      <SecurityPasskeyCard
        passkey={registrationPasskey}
        continueLabel="I Saved It, Open My Account"
        onContinue={() => {
          startTransition(() => {
            window.location.href = "/account/profile";
          });
        }}
      />
    );
  }

  async function resendOtp() {
    try {
      const response = await fetch(apiUrl("/auth/resend-email-otp"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingEmail })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message);
      toast.show("A new verification code has been sent.", "success");
    } catch (error) {
      toast.show(error.message || "Could not resend verification code.", "error");
    }
  }

  if (pendingEmail) {
    return (
      <form onSubmit={verifyOtp} className="section-frame mx-auto max-w-xl rounded-[0.35rem] p-6 sm:p-8">
        <KeyRound className="h-7 w-7" />
        <h2 className="mt-4 text-2xl font-black">Verify your email</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Enter the six-digit code sent to {maskedEmail}.</p>
        <Field label="Verification code">
          <input value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" className={inputClass} placeholder="000000" required />
        </Field>
        <div className="mt-5 flex flex-wrap gap-3">
          <button disabled={verifying || otp.length !== 6} className={buttonClass}>
            {verifying ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
            Verify Email
          </button>
          <button type="button" onClick={resendOtp} className="rounded-[0.35rem] border border-black/15 px-5 py-3 text-sm font-bold">Resend code</button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={onSubmit} className="section-frame rounded-[0.35rem] p-6 sm:p-8">
      <h2 className="text-xl font-black">Account details</h2>
      <FormNotice state={formState} message={formMessage} />
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <InputField register={register} errors={errors} name="fullName" label="Full Name" />
        <InputField register={register} errors={errors} name="companyName" label="Company Name" />
        <InputField register={register} errors={errors} name="email" label="Email" type="email" />
        <InputField register={register} errors={errors} name="phone" label="Mobile Number" />
        <InputField register={register} errors={errors} name="gstNumber" label="GST Number (optional)" />
        <InputField register={register} errors={errors} name="panNumber" label="PAN (optional)" />
        <InputField register={register} errors={errors} name="password" label="Password" type="password" />
        <InputField register={register} errors={errors} name="confirmPassword" label="Confirm Password" type="password" />
      </div>
      <AddressFields title="Billing address" prefix="billingAddress" register={register} errors={errors.billingAddress} />
      <label className="mt-6 flex items-center gap-3 text-sm font-semibold">
        <input type="checkbox" {...register("sameAsBilling")} />
        Shipping address is the same as billing
      </label>
      {!sameAsBilling ? <AddressFields title="Shipping address" prefix="shippingAddress" register={register} errors={errors.shippingAddress} /> : null}
      <div className="mt-6">
        <TurnstileField key={challengeKey} action="register" onToken={setTurnstileToken} />
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="submit" disabled={isSubmitting} className={buttonClass}>
          {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <UserRoundPlus className="h-4 w-4" />}
          {isSubmitting ? "Sending verification code" : "Create Account"}
        </button>
        <Link href="/login" className="text-sm font-bold text-black">Already registered? Login</Link>
      </div>
      <FormNotice state={formState} message={formMessage} />
    </form>
  );
}

function AddressFields({ title, prefix, register, errors = {} }) {
  return (
    <>
      <h2 className="mt-8 text-xl font-black">{title}</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {[
          ["label", "Label"],
          ["contactName", "Contact person"],
          ["phone", "Mobile number"],
          ["companyName", "Company"],
          ["gstNumber", "GST Number"],
          ["addressLine1", "Address line 1"],
          ["addressLine2", "Address line 2"],
          ["landmark", "Landmark"],
          ["city", "City"],
          ["state", "State"],
          ["postalCode", "Pincode"],
          ["country", "Country"]
        ].map(([name, label]) => (
          <Field key={name} label={label} error={errors?.[name]?.message}>
            <input {...register(`${prefix}.${name}`)} className={inputClass} />
          </Field>
        ))}
      </div>
    </>
  );
}

function InputField({ name, label, register, errors, type = "text" }) {
  return (
    <Field label={label} error={errors[name]?.message}>
      <input {...register(name)} className={inputClass} type={type} />
    </Field>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="mt-4 block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      {children}
      {error ? <span className="mt-2 block text-xs text-rose-600">{error}</span> : null}
    </label>
  );
}

function FormNotice({ state, message }) {
  if (!message) return null;
  const className = state === "success"
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : "border-rose-200 bg-rose-50 text-rose-700";
  return (
    <div className={`mt-4 rounded-[0.8rem] border px-4 py-3 text-sm font-semibold ${className}`}>
      {message}
    </div>
  );
}

function getFirstFormError(errors) {
  for (const value of Object.values(errors)) {
    if (!value) continue;
    if (typeof value.message === "string") return value.message;
    if (typeof value === "object") {
      const nested = getFirstFormError(value);
      if (nested) return nested;
    }
  }
  return null;
}

function getSafeErrorMessage(error, fallback) {
  if (error?.name === "AbortError") {
    return "Request timed out. Please check your connection and try again.";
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

const inputClass = "w-full rounded-[0.35rem] border border-black/15 bg-white px-4 py-3 text-sm outline-none focus:border-black";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-[0.35rem] bg-black px-6 py-3 text-sm font-bold text-white disabled:opacity-60";

export { RegisterForm };
