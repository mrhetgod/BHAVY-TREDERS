"use client";

import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { getCurrentUser, logoutCustomer } from "@/lib/customer-store";

const adminRoles = new Set(["ADMIN", "SUPER_ADMIN", "SALES_EXECUTIVE"]);

function AdminAuthGate({ children }) {
  const [state, setState] = useState({ checked: false, allowed: false });

  useEffect(() => {
    let mounted = true;
    queueMicrotask(async () => {
      const user = await getCurrentUser();
      const allowed = Boolean(user?.role && adminRoles.has(user.role));

      if (!mounted) {
        return;
      }

      if (!allowed) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }

      setState({ checked: true, allowed });
    });

    return () => {
      mounted = false;
    };
  }, []);

  async function handleLogout() {
    await logoutCustomer();
    window.location.href = "/login";
  }

  if (!state.checked || !state.allowed) {
    return (
      <section className="section-frame rounded-[2rem] p-8">
        <p className="text-sm font-semibold text-[var(--muted)]">Checking secure admin session...</p>
      </section>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 rounded-[0.35rem] border border-black/10 bg-white px-4 py-2 text-xs font-bold text-black"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
      {children}
    </div>
  );
}

export {
  AdminAuthGate
};
