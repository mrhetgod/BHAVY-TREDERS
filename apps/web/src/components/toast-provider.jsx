"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Info, LoaderCircle, TriangleAlert, X } from "lucide-react";

const ToastContext = createContext(null);
const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: TriangleAlert,
  info: Info,
  loading: LoaderCircle
};

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback((message, type = "info") => {
    const id = `${type}:${message}`;
    setToasts((current) => {
      if (current.some((toast) => toast.id === id)) return current;
      return [...current.slice(-3), { id, message, type }];
    });
    if (type !== "loading") {
      window.setTimeout(() => dismiss(id), type === "error" ? 6500 : 3800);
    }
    return id;
  }, [dismiss]);

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 left-4 right-4 z-[100] flex flex-col items-end gap-2 sm:left-auto sm:w-[24rem]" aria-live="polite">
        {toasts.map((toast) => {
          const Icon = icons[toast.type] ?? Info;
          return (
            <div key={toast.id} className="flex w-full items-start gap-3 rounded-[0.35rem] border border-black/10 bg-white p-4 shadow-[0_18px_44px_rgba(0,0,0,0.16)]">
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${toast.type === "loading" ? "animate-spin" : ""}`} />
              <p className="flex-1 text-sm font-semibold text-black">{toast.message}</p>
              <button type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss notification">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider.");
  }
  return context;
}

export { ToastProvider, useToast };
