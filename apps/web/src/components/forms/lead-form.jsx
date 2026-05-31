"use client";
import { startTransition, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Send } from "lucide-react";
import { apiUrl } from "@/lib/api-url";
import { useToast } from "@/components/toast-provider";
import { TurnstileField, validateTurnstileBeforeSubmit } from "@/components/turnstile-field";
const schema = z.object({
  name: z.string().min(2, "Please enter the contact name."),
  companyName: z.string().min(2, "Please enter the business or institution name."),
  email: z.email("Enter a valid email address."),
  phone: z.string().min(10, "Enter a valid phone number."),
  industry: z.string().min(2, "Select or enter an industry."),
  message: z.string().min(20, "Please provide procurement requirements."),
  gstNumber: z.string().optional(),
  quantityHint: z.string().optional(),
  city: z.string().optional(),
  subject: z.string().min(2, "Enter a subject.")
});
function LeadForm({
  type,
  title,
  description,
  context,
  sourcePage
}) {
  const toast = useToast();
  const [serverMessage, setServerMessage] = useState(null);
  const [requestState, setRequestState] = useState(
    "idle"
  );
  const [turnstileToken, setTurnstileToken] = useState("");
  const [challengeKey, setChallengeKey] = useState(0);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(schema)
  });
  const onSubmit = handleSubmit(async (values) => {
    setServerMessage(null);
    setRequestState("idle");
    const turnstileCheck = validateTurnstileBeforeSubmit(turnstileToken);
    if (!turnstileCheck.ok) {
      setRequestState("error");
      setServerMessage(turnstileCheck.message);
      toast.show(turnstileCheck.message, "error");
      return;
    }
    const payload = {
      ...values,
      type,
      context,
      sourcePage: sourcePage ?? getDefaultSourcePage(type),
      turnstileToken: turnstileToken || undefined
    };
    try {
      const response = await fetch(
        apiUrl("/public/leads"),
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );
      if (!response.ok) {
        throw new Error(await getResponseMessage(response));
      }
      startTransition(() => {
        setRequestState("success");
        setServerMessage(
          "Your request has been submitted. Bhavy Traders can now route it to sales, quotations, or dealer onboarding."
        );
        reset();
        toast.show(type === "SUPPORT" ? "Support request submitted." : type === "CONTACT" ? "Contact request submitted." : "Quote request submitted.", "success");
      });
    } catch (error) {
      setRequestState("error");
      setServerMessage(
        error.message || "Your request could not be saved right now. Please retry or contact us by phone."
      );
      toast.show(error.message || "Request could not be saved. Please try again.", "error");
    } finally {
      setTurnstileToken("");
      setChallengeKey((value) => value + 1);
    }
  });
  return <div className="section-frame rounded-[2rem] p-6 sm:p-8">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.26em] text-[var(--primary)]">
          {title}
        </p>
        <p className="mt-3 text-base leading-7 text-[var(--muted)]">{description}</p>
      </div>

      <form onSubmit={onSubmit} className="mt-8 grid gap-5 md:grid-cols-2">
        <Field label="Contact Person" error={errors.name?.message}>
          <input {...register("name")} className={inputClass} placeholder="Full name" />
        </Field>
        <Field label="Company / Institution" error={errors.companyName?.message}>
          <input
    {...register("companyName")}
    className={inputClass}
    placeholder="Business name"
  />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input
    {...register("email")}
    className={inputClass}
    type="email"
    placeholder="procurement@company.com"
  />
        </Field>
        <Field label="Phone" error={errors.phone?.message}>
          <input {...register("phone")} className={inputClass} placeholder="+91" />
        </Field>
        <Field label="Industry" error={errors.industry?.message}>
          <input
    {...register("industry")}
    className={inputClass}
    placeholder="Hospitality / Healthcare / Manufacturing"
  />
        </Field>
        <Field label="Subject" error={errors.subject?.message}>
          <input {...register("subject")} className={inputClass} placeholder={type === "SUPPORT" ? "Invoice help / delivery issue" : "Product requirement"} />
        </Field>
        <Field label="City / Delivery Zone" error={errors.city?.message}>
          <input {...register("city")} className={inputClass} placeholder="Ahmedabad" />
        </Field>
        <Field label="GST Number" error={errors.gstNumber?.message}>
          <input
    {...register("gstNumber")}
    className={inputClass}
    placeholder="Optional for business billing"
  />
        </Field>
        <Field label="Estimated Quantity" error={errors.quantityHint?.message}>
          <input
    {...register("quantityHint")}
    className={inputClass}
    placeholder="MOQ, monthly usage, or project quantity"
  />
        </Field>
        <Field
    label="Requirement Details"
    error={errors.message?.message}
    className="md:col-span-2"
  >
          <textarea
    {...register("message")}
    className={`${inputClass} min-h-36 resize-y`}
    placeholder="Share product names, site requirements, order schedule, and any technical or commercial notes."
  />
        </Field>

        <div className="md:col-span-2">
          <TurnstileField key={challengeKey} action={`lead-${type.toLowerCase()}`} onToken={setTurnstileToken} />
        </div>
        <div className="md:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
    type="submit"
    disabled={isSubmitting}
    className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-6 py-3 text-sm font-bold text-white shadow-[0_14px_35px_rgba(11,61,145,0.28)] disabled:cursor-not-allowed disabled:opacity-60"
  >
            {isSubmitting ? <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Sending request
              </> : <>
                <Send className="h-4 w-4" />
                Submit request
              </>}
          </button>
          {serverMessage ? <p
    className={`text-sm ${requestState === "success" ? "text-emerald-700" : "text-amber-700"}`}
  >
              {serverMessage}
            </p> : null}
        </div>
      </form>
  </div>;
}

function getDefaultSourcePage(type) {
  if (type === "SUPPORT") return "Support";
  if (type === "CONTACT") return "Contact Us";
  if (type === "DISTRIBUTOR") return "Become Distributor";
  return "Request Quotation";
}

async function getResponseMessage(response) {
  const responseText = await response.text().catch(() => "");
  try {
    const parsed = JSON.parse(responseText);
    return Array.isArray(parsed.message)
      ? parsed.message.join(" ")
      : parsed.message ?? "Unable to submit request.";
  } catch {
    return responseText || "Unable to submit request.";
  }
}
function Field({
  label,
  error,
  children,
  className
}) {
  return <label className={className}>
      <span className="mb-2 block text-sm font-semibold text-[var(--foreground)]">
        {label}
      </span>
      {children}
      {error ? <span className="mt-2 block text-xs text-rose-600">{error}</span> : null}
    </label>;
}
const inputClass = "w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--primary)]";
export {
  LeadForm
};
