"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { categories, company } from "@/lib/site-data";

const quickLinks = [
  { href: "/about", label: "About Us" },
  { href: "/products", label: "Our Products" },
  { href: "/industries", label: "Industries" },
  { href: "/brands", label: "Brands" },
  { href: "/bulk-order", label: "Bulk Order" }
];

const serviceLinks = [
  { href: "/request-quotation", label: "Request Quote" },
  { href: "/returns", label: "Return Policy" },
  { href: "/faq", label: "FAQs" },
  { href: "/support", label: "Support" },
  { href: "/contact", label: "Contact Us" }
];

function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/account")) {
    return null;
  }

  return (
    <footer className="mt-10 border-t border-black bg-black text-white">
      <div className="mx-auto grid max-w-[100rem] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.8fr_0.8fr_1fr] lg:px-8">
        <div>
          <Image
            src="/brand/bhavy-traders-logo.png"
            alt="Bhavy Traders Logo"
            width={1405}
            height={1119}
            className="h-auto w-full max-w-[13rem] rounded-[0.25rem] bg-white object-contain"
          />
          <h3 className="mt-4 text-lg font-extrabold leading-8">
            Industrial cleaning and hygiene solutions for enterprise, institutional, and retail buyers.
          </h3>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/72">
            {company.intro}
          </p>
          <div className="mt-5 space-y-1 text-sm text-white/82">
            <p>{company.location}</p>
            <p>{company.email}</p>
            <p>{company.phone}</p>
            <p>{company.supportHours}</p>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-[0.22em] text-white/82">Quick Links</h4>
          <div className="mt-4 grid gap-3">
            {quickLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[0.25rem] border border-white/10 bg-white/6 px-4 py-3 text-sm font-semibold text-white/90 transition hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-[0.22em] text-white/82">Product Groups</h4>
          <div className="mt-4 grid gap-3">
            {categories.slice(0, 5).map((category) => (
              <Link
                key={category.slug}
                href={`/categories/${category.slug}`}
                className="rounded-[0.25rem] border border-white/10 bg-white/6 px-4 py-3 text-sm font-semibold text-white/90 transition hover:bg-white/10"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-[0.22em] text-white/82">Customer Service</h4>
          <div className="mt-4 grid gap-3">
            {serviceLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[0.25rem] border border-white/10 bg-white/6 px-4 py-3 text-sm font-semibold text-white/90 transition hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[100rem] flex-col gap-3 px-4 py-4 text-sm text-white/65 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p>© 2026 Bhavy Traders. All rights reserved.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white">Terms & Conditions</Link>
            <Link href="/returns" className="hover:text-white">Return Policy</Link>
            <Link href="/sitemap.xml" className="hover:text-white">Site Map</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export {
  SiteFooter
};
