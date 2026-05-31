"use client";

import { useState } from "react";
import { CheckCircle2, Copy, ShieldAlert } from "lucide-react";
import { useToast } from "@/components/toast-provider";

function SecurityPasskeyCard({
  passkey,
  title = "Important Security Passkey",
  description = "This passkey will be shown only once. Copy it and keep it safe. You will need it for future login and password recovery. For your security, we cannot show this passkey again.",
  continueLabel = "Continue",
  onContinue
}) {
  const toast = useToast();
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyPasskey() {
    try {
      await navigator.clipboard.writeText(passkey);
      setCopied(true);
      toast.show("Passkey copied. Save it somewhere private.", "success");
    } catch {
      toast.show("Copy failed. Select and copy the passkey manually.", "error");
    }
  }

  return (
    <section className="section-frame mx-auto max-w-2xl rounded-[1.5rem] border-2 border-amber-300 bg-amber-50 p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="rounded-2xl bg-amber-200 p-3 text-amber-950">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-800">Shown only once</p>
          <h2 className="mt-2 text-2xl font-black text-amber-950">{title}</h2>
          <p className="mt-3 text-sm leading-7 text-amber-900">{description}</p>
        </div>
      </div>

      <div className="mt-6 rounded-[1rem] border border-amber-300 bg-white p-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800">Your passkey</p>
        <code className="mt-3 block select-all break-all rounded-[0.75rem] bg-slate-950 px-4 py-4 text-center text-lg font-black tracking-[0.18em] text-white">
          {passkey}
        </code>
        <button
          type="button"
          onClick={copyPasskey}
          className="mt-4 inline-flex items-center gap-2 rounded-[0.75rem] bg-black px-4 py-3 text-sm font-bold text-white"
        >
          {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy Passkey"}
        </button>
      </div>

      <label className="mt-5 flex items-start gap-3 rounded-[1rem] bg-white p-4 text-sm font-semibold text-amber-950">
        <input
          type="checkbox"
          checked={saved}
          onChange={(event) => setSaved(event.target.checked)}
          className="mt-1"
        />
        <span>I have copied and safely saved my passkey.</span>
      </label>

      {onContinue ? (
        <button
          type="button"
          disabled={!saved}
          onClick={onContinue}
          className="mt-5 w-full rounded-[0.95rem] bg-[var(--primary)] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
        >
          {continueLabel}
        </button>
      ) : null}
    </section>
  );
}

export {
  SecurityPasskeyCard
};
