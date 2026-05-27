"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ClipboardList,
  LayoutGrid,
  Mail,
  Menu,
  Phone,
  Search,
  ShieldCheck,
  ShoppingCart,
  SquareUserRound,
  Truck,
  X
} from "lucide-react";
import { getCartItems, getCurrentUser } from "@/lib/customer-store";
import { categories, company } from "@/lib/site-data";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/products", label: "Products" },
  { href: "/industries", label: "Industries" },
  { href: "/brands", label: "Brands" },
  { href: "/services", label: "Services" },
  { href: "/resources", label: "Resources" },
  { href: "/contact", label: "Contact Us" }
];

function SiteHeader({ phone }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [customerState, setCustomerState] = useState({
    isLoggedIn: false,
    cartCount: 0
  });

  useEffect(() => {
    async function loadCustomerState() {
      setCustomerState({
        isLoggedIn: Boolean(await getCurrentUser()),
        cartCount: (await getCartItems()).length
      });
    }

    queueMicrotask(loadCustomerState);
    window.addEventListener("bhavy-store-updated", loadCustomerState);
    window.addEventListener("storage", loadCustomerState);
    return () => {
      window.removeEventListener("bhavy-store-updated", loadCustomerState);
      window.removeEventListener("storage", loadCustomerState);
    };
  }, []);

  const accountAction = customerState.isLoggedIn
    ? { href: "/account/profile", label: "Profile" }
    : { href: "/register", label: "Login / Register" };

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-white shadow-[0_10px_28px_rgba(0,0,0,0.08)]">
      <div className="bg-[var(--primary-deep)] text-white">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-3 px-4 py-2 text-[11px] font-semibold sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              ISO 9001:2015 Certified Company
            </span>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <Mail className="h-3.5 w-3.5 text-[var(--accent)]" />
              {company.email}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-white/85">
            <span className="hidden items-center gap-1.5 md:inline-flex">
              <Truck className="h-3.5 w-3.5 text-[var(--accent)]" />
              Pan India delivery for commercial buyers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[var(--accent)]" />
              {phone}
            </span>
          </div>
        </div>
      </div>

      <div className="border-b border-[var(--border)] bg-white">
        <div className="mx-auto flex max-w-[100rem] items-center gap-2 px-3 py-3 sm:gap-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 shrink items-center sm:shrink-0">
            <Image
              src="/brand/bhavy-traders-logo.png"
              alt="Bhavy Traders Logo"
              width={1405}
              height={1119}
              className="h-16 w-auto object-contain sm:h-[5rem] lg:h-[5.4rem]"
              priority
            />
          </Link>

          <Link
            href="/search"
            className="mx-auto hidden h-11 max-w-2xl flex-1 items-center overflow-hidden rounded-[0.32rem] border border-black/15 bg-white shadow-[0_5px_16px_rgba(0,0,0,0.04)] transition hover:border-black lg:flex"
          >
            <span className="flex flex-1 items-center gap-3 px-4 text-sm text-[var(--muted)]">
              Search for products, categories, brands...
            </span>
            <span className="inline-flex h-full items-center gap-2 bg-[var(--accent)] px-5 text-sm font-bold text-black">
              <Search className="h-4 w-4" />
              Search
            </span>
          </Link>

          <div className="hidden shrink-0 flex-wrap items-center justify-end gap-3 lg:flex">
            <HeaderAction href="/bulk-order" icon={LayoutGrid} label="Bulk Order" />
            <HeaderAction href="/request-quotation" icon={ClipboardList} label="Request Quote" />
            <HeaderAction href={accountAction.href} icon={SquareUserRound} label={accountAction.label} />
            <HeaderAction href="/cart" icon={ShoppingCart} label={`Cart (${customerState.cartCount})`} />
          </div>

          <div className="ml-auto flex shrink-0 items-center justify-end gap-2 lg:hidden">
            <HeaderAction compact href="/request-quotation" icon={ClipboardList} label="Quote" className="hidden min-[360px]:inline-flex" />
            <HeaderAction compact href="/cart" icon={ShoppingCart} label="Cart" />
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[0.35rem] border border-black/15 bg-white text-black"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-black/10 bg-white">
        <div className="mx-auto flex max-w-[100rem] flex-col gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <Link
            href="/search"
            className="flex h-12 min-w-0 items-center overflow-hidden rounded-[0.35rem] border border-black/15 bg-white lg:hidden"
          >
            <span className="flex min-w-0 flex-1 items-center px-4 text-sm text-[var(--muted)]">
              Search for products, categories, brands...
            </span>
            <span className="inline-flex h-full items-center justify-center bg-[var(--accent)] px-4 text-[var(--primary-deep)]">
              <Search className="h-4 w-4" />
            </span>
          </Link>

          <div className="hidden items-center rounded-[0.25rem] bg-black px-3 py-2 text-white lg:flex">
            <Link
              href="/products"
              className="inline-flex shrink-0 items-center gap-2 rounded-[0.25rem] bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-black"
            >
              <LayoutGrid className="h-4 w-4" />
              All Categories
            </Link>

            <nav className="ml-5 flex flex-wrap items-center gap-1">
              {navItems.map((item) => {
                const active = item.href === "/" ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative px-3 py-2 text-sm font-semibold transition-colors xl:px-4",
                      active
                        ? "text-white after:absolute after:inset-x-3 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-[var(--accent)]"
                        : "text-white/82 hover:text-white"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="ml-auto hidden max-w-[28rem] flex-wrap items-center justify-end gap-2 xl:flex">
              {categories.slice(0, 3).map((category) => (
                <Link
                  key={category.slug}
                  href={`/categories/${category.slug}`}
                  className="rounded-[0.25rem] border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/90 transition hover:bg-white/10"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>

          <div className={cn("rounded-[0.35rem] bg-black px-3 py-3 text-white lg:hidden", menuOpen ? "block" : "hidden")}>
            <Link
              href="/products"
              onClick={() => setMenuOpen(false)}
              className="mb-3 inline-flex items-center gap-2 rounded-[0.25rem] bg-[var(--accent)] px-4 py-3 text-sm font-bold text-black"
            >
              <LayoutGrid className="h-4 w-4" />
              All Categories
            </Link>

            <nav className="grid gap-1">
              {navItems.map((item) => {
                const active = item.href === "/" ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "rounded-[0.25rem] px-4 py-3 text-sm font-semibold transition-colors",
                      active ? "bg-white text-black" : "text-white/85 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <HeaderAction href="/bulk-order" icon={LayoutGrid} label="Bulk Order" />
              <HeaderAction href={accountAction.href} icon={SquareUserRound} label={accountAction.label} />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {categories.slice(0, 4).map((category) => (
                <Link
                  key={category.slug}
                  href={`/categories/${category.slug}`}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white/85 transition hover:bg-white/10"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function HeaderAction({ href, icon: Icon, label, compact = false, className }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-[0.32rem] border border-black/15 bg-white text-sm font-semibold text-black transition hover:-translate-y-0.5 hover:border-black hover:shadow-[0_10px_20px_rgba(0,0,0,0.08)]",
        compact ? "h-11 w-11 justify-center px-0 py-0" : "px-4 py-3",
        className
      )}
    >
      <Icon className="h-4 w-4 text-black" />
      {!compact ? <span>{label}</span> : null}
    </Link>
  );
}

export {
  SiteHeader
};
