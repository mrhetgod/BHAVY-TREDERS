"use client";

import { useCallback, useEffect, useRef } from "react";
import Script from "next/script";

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
const turnstileRequired = process.env.NODE_ENV === "production";
const safeTurnstileError = "Security verification failed. Please refresh and try again.";

function TurnstileField({ action, onToken }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);

  const renderWidget = useCallback(() => {
    if (!siteKey || !containerRef.current || !window.turnstile || widgetIdRef.current !== null) {
      return;
    }

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action,
      theme: "light",
      size: "flexible",
      callback: (token) => onToken(token),
      "expired-callback": () => onToken(""),
      "error-callback": () => onToken("")
    });
  }, [action, onToken]);

  useEffect(() => {
    renderWidget();
    return () => {
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
      }
    };
  }, [renderWidget]);

  if (!siteKey) {
    if (!turnstileRequired) {
      return null;
    }

    return (
      <div className="rounded-[1rem] border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
        {safeTurnstileError}
      </div>
    );
  }

  return (
    <div className="grid gap-2">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={renderWidget}
      />
      <div ref={containerRef} className="min-h-[4.1rem]" />
      <p className="text-xs text-[var(--muted)]">Security verification is required before submitting.</p>
    </div>
  );
}

function validateTurnstileBeforeSubmit(token) {
  if (!turnstileRequired) {
    return { ok: true, message: "" };
  }

  if (!siteKey || !token) {
    return { ok: false, message: safeTurnstileError };
  }

  return { ok: true, message: "" };
}

export {
  TurnstileField,
  validateTurnstileBeforeSubmit
};
