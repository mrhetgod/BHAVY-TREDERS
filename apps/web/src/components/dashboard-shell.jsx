"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellRing,
  Boxes,
  BriefcaseBusiness,
  Building2,
  CircleUserRound,
  ClipboardList,
  CreditCard,
  FileChartColumnIncreasing,
  FileCog,
  FileText,
  Headset,
  LayoutDashboard,
  MapPinned,
  MessageSquareWarning,
  PackageSearch,
  PackageCheck,
  Repeat2,
  ScrollText,
  ShieldCheck,
  Settings,
  ShoppingCart,
  Truck,
  Users
} from "lucide-react";
import { cn } from "@/lib/utils";

const iconMap = {
  dashboard: LayoutDashboard,
  orders: ShoppingCart,
  repeat: Repeat2,
  quotes: ScrollText,
  invoice: FileText,
  support: Headset,
  location: MapPinned,
  profile: CircleUserRound,
  products: Boxes,
  bulkOrders: PackageCheck,
  customers: Users,
  leads: BriefcaseBusiness,
  payments: CreditCard,
  inventory: PackageCheck,
  category: ClipboardList,
  brand: Building2,
  supplier: Truck,
  returns: PackageSearch,
  complaints: MessageSquareWarning,
  reports: FileChartColumnIncreasing,
  cms: FileCog,
  security: ShieldCheck,
  settings: Settings
};

function DashboardShell({ title, subtitle, navigation, children, variant = "account" }) {
  const pathname = usePathname();
  const isAdmin = variant === "admin";

  return (
    <div className="grid gap-6 py-8 lg:grid-cols-[17rem_1fr]">
      <aside className={cn("h-fit rounded-[2rem] p-5 shadow-[0_20px_45px_rgba(7,28,70,0.14)]", isAdmin ? "bg-[linear-gradient(180deg,#08255e,#0b3d91)] text-white" : "border border-[var(--border)] bg-white")}>
        <Link href="/" className="flex items-center gap-3 rounded-[1.4rem] border border-white/10 bg-white/10 px-4 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent)] text-[var(--primary-deep)]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-black">BHAVY TRADERS</p>
            <p className={cn("text-xs uppercase tracking-[0.2em]", isAdmin ? "text-white/65" : "text-[var(--muted)]")}>
              {isAdmin ? "Admin Console" : "Client Workspace"}
            </p>
          </div>
        </Link>

        <nav className="mt-6 grid gap-2">
          {navigation.map((item) => {
            const active = item.href === pathname;
            const Icon = iconMap[item.icon] ?? BellRing;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-[1rem] px-4 py-3 text-sm font-semibold transition",
                  active
                    ? isAdmin
                      ? "bg-white text-[var(--primary-deep)]"
                      : "bg-[var(--primary)] text-white"
                    : isAdmin
                      ? "text-white/78 hover:bg-white/10 hover:text-white"
                      : "text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--primary)]"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <section className="flex flex-col gap-6">
        <div className="section-frame rounded-[2rem] px-6 py-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--primary)]">
            {isAdmin ? "Enterprise Operations" : "Customer Workspace"}
          </p>
          <h1 className="mt-3 text-3xl font-black text-[var(--primary-deep)] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted)]">
            {subtitle}
          </p>
        </div>
        {children}
      </section>
    </div>
  );
}

export {
  DashboardShell
};
