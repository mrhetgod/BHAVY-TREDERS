import Image from "next/image";
import Link from "next/link";
import {
  BedDouble,
  CircleCheckBig,
  Clock3,
  Factory,
  GraduationCap,
  Hospital,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  UtensilsCrossed
} from "lucide-react";
import { AnimatedSection } from "@/components/motion/animated-section";
import { ButtonLink } from "@/components/button-link";
import { ProductCard } from "@/components/product-card";
import { BrandStrip } from "@/components/brand-strip";
import { brandProfiles, company, products } from "@/lib/site-data";
import { featuredProductSlugs, heroCategories } from "@/lib/experience-data";
import { labelToSlug } from "@/lib/utils";
import { fetchPublicJson } from "@/lib/server-api";
import { normalizeApiProduct } from "@/lib/product-api-normalizer";

const categoryLabels = {
  "chemical-products": "Cleaning Chemicals",
  "machinery-equipment": "Cleaning Equipment",
  "brushware-tools": "Janitorial Supplies",
  "paper-hygiene": "Paper Products",
  "cloth-wiping": "Personal Care",
  "ppe-safety": "PPE & Safety"
};

const industries = [
  { label: "Manufacturing & Engineering", icon: Factory },
  { label: "Hotels & Hospitality", icon: BedDouble },
  { label: "Healthcare & Hospitals", icon: Hospital },
  { label: "Retail & Food Service", icon: UtensilsCrossed },
  { label: "Education Campuses", icon: GraduationCap },
  { label: "Facility Management Contractors", icon: Truck },
  { label: "Public Washroom Maintenance", icon: Store },
  { label: "Corporate Facilities", icon: ShoppingBag }
];

const whyChoose = [
  {
    icon: ShieldCheck,
    title: "Premium Quality",
    text: "Best quality products"
  },
  {
    icon: PackageCheck,
    title: "Wide Range",
    text: "5000+ products"
  },
  {
    icon: CircleCheckBig,
    title: "Competitive Pricing",
    text: "Best market prices"
  },
  {
    icon: Truck,
    title: "Timely Delivery",
    text: "Pan India delivery"
  },
  {
    icon: Clock3,
    title: "Expert Support",
    text: "24/7 customer support"
  }
];

async function getFeaturedProducts() {
  const response = await fetchPublicJson("/public/products");

  if (response.available && Array.isArray(response.data)) {
    const liveProducts = response.data.map(normalizeApiProduct);
    const selectedProducts = featuredProductSlugs
      .map((slug) => liveProducts.find((product) => product.slug === slug))
      .filter(Boolean);

    return selectedProducts.length > 0 ? selectedProducts : liveProducts.slice(0, 6);
  }

  return featuredProductSlugs
    .map((slug) => products.find((product) => product.slug === slug))
    .filter(Boolean);
}

async function Home() {
  const featuredProducts = await getFeaturedProducts();

  return (
    <div className="flex flex-col gap-8 pb-10">
      <section className="mt-5 overflow-hidden rounded-[0.25rem] bg-black text-white shadow-[0_22px_48px_rgba(0,0,0,0.2)]">
        <div className="relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_34%,rgba(247,185,0,0.22),transparent_34%),linear-gradient(90deg,rgba(0,0,0,0.97)_0%,rgba(0,0,0,0.88)_48%,rgba(0,0,0,0.76)_100%)]" />

          <div className="relative px-5 py-8 sm:px-8 lg:px-10">
            <div className="grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
              <div>
                <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-[var(--accent)]">Your trusted partner in</p>
                <h1 className="max-w-3xl text-4xl font-black leading-[1.12] sm:text-5xl">
                  Industrial Cleaning &amp; Hygiene Solutions for Every Industry
                </h1>
                <p className="mt-5 max-w-2xl text-sm leading-7 text-white/82 sm:text-base">
                  Wide range of cleaning chemicals, equipment, PPE, paper products, and hygiene solutions for commercial and industrial needs.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink href="/products" className="rounded-[0.25rem] bg-[var(--accent)] text-black shadow-none hover:bg-[#ffd84f]">
                    Shop All Products
                  </ButtonLink>
                  <ButtonLink href="/request-quotation" variant="secondary" className="rounded-[0.25rem] border-white/25 bg-transparent text-white hover:border-white hover:bg-white/10 hover:text-white">
                    Request a Quote
                  </ButtonLink>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_10.5rem]">
                <div className="relative min-h-[24rem] overflow-hidden sm:min-h-[29rem] lg:-mr-1 lg:min-h-[30rem]">
                  <Image
                    src="/hero/bhavy-traders-main-banner.png"
                    alt="Bhavy Traders Cleaning Products Banner"
                    fill
                    className="object-cover object-center p-0 opacity-95 drop-shadow-[0_28px_35px_rgba(0,0,0,0.6)] [-webkit-mask-image:linear-gradient(90deg,transparent_0%,black_14%,black_100%)] [mask-image:linear-gradient(90deg,transparent_0%,black_14%,black_100%)]"
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                  />
                </div>
                <div className="grid gap-3">
                  {whyChoose.slice(0, 4).map(({ icon: Icon, title, text }) => (
                    <div key={title} className="rounded-[0.25rem] border border-white/10 bg-white/5 px-4 py-3">
                      <Icon className="h-5 w-5 text-[var(--accent)]" />
                      <p className="mt-2 text-sm font-bold">{title}</p>
                      <p className="mt-1 text-xs text-white/65">{text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 grid gap-3 border-t border-white/10 bg-white px-3 py-4 text-black sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Products", value: "5000+" },
                { label: "Happy Clients", value: "1000+" },
                { label: "Brands", value: `${brandProfiles.length}+` },
                { label: "ISO", value: "Certified" },
                { label: "Support", value: "24/7" }
              ].map((item) => (
                <div key={item.label} className="px-4 py-2 text-center">
                  <p className="text-xl font-black text-black">{item.value}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <AnimatedSection className="section-frame rounded-[0.35rem] px-5 py-7 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-black text-black">Shop By Category</h2>
          <Link href="/products" className="rounded-[0.25rem] border border-black/15 px-4 py-2 text-sm font-bold text-black">
            View All Categories
          </Link>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {heroCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/categories/${category.slug}`}
              className="rounded-[0.25rem] border border-black/10 bg-white px-4 py-5 text-center shadow-[0_10px_24px_rgba(0,0,0,0.05)] transition hover:-translate-y-1 hover:border-black/25"
            >
              <div className="relative mx-auto h-24 w-full max-w-[7rem]">
                {category.imagePath ? (
                  <Image
                    src={category.imagePath}
                    alt={category.name}
                    fill
                    className="object-contain"
                    sizes="112px"
                  />
                ) : null}
              </div>
              <p className="mt-4 text-sm font-bold text-[var(--primary-deep)]">
                {categoryLabels[category.slug] ?? category.name}
              </p>
            </Link>
          ))}
        </div>
      </AnimatedSection>

      <AnimatedSection className="section-frame rounded-[1.7rem] px-5 py-7 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-black text-[var(--primary-deep)]">Industries We Serve</h2>
          <Link href="/industries" className="rounded-[0.85rem] border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--primary)]">
            View All Industries
          </Link>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-8">
          {industries.map(({ label, icon: Icon }) => (
            <Link
              key={label}
              href={`/industries/${labelToSlug(label)}`}
              className="rounded-[1.05rem] border border-[var(--border)] bg-white px-3 py-4 text-center transition hover:-translate-y-1"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-soft)] text-[var(--primary)]">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">{label}</p>
            </Link>
          ))}
        </div>
      </AnimatedSection>

      <AnimatedSection className="overflow-hidden rounded-[1.6rem] bg-[var(--primary-deep)] px-5 py-6 text-white shadow-[0_20px_45px_rgba(7,28,70,0.22)] sm:px-8">
        <h2 className="text-center text-2xl font-black">Why Choose Bhavy Traders?</h2>
        <div className="mt-6 grid gap-4 lg:grid-cols-5">
          {whyChoose.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-[1rem] border border-white/10 bg-white/6 px-4 py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-[var(--accent)]">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-bold">{title}</p>
              <p className="mt-1 text-xs text-white/72">{text}</p>
            </div>
          ))}
        </div>
      </AnimatedSection>

      <AnimatedSection className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="section-frame rounded-[1.7rem] p-6 sm:p-8">
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-[var(--primary)]">About Bhavy Traders</p>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            Founded in 2014, Bhavy Traders is a trusted supplier of commercial cleaning, hygiene, and institutional support products. We serve healthcare, hospitality, industrial, retail, and facility management clients with product availability, application guidance, and dependable service support.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            {[
              { label: "Years Experience", value: "10+" },
              { label: "Happy Clients", value: "1000+" },
              { label: "States Coverage", value: "25+" },
              { label: "Client Satisfaction", value: "99%" }
            ].map((item) => (
              <div key={item.label} className="rounded-[1rem] border border-[var(--border)] bg-white px-4 py-5 text-center">
                <p className="text-2xl font-black text-[var(--primary-deep)]">{item.value}</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{item.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <ButtonLink href="/about" variant="secondary">Know More About Us</ButtonLink>
          </div>
        </section>

        <section className="overflow-hidden rounded-[1.7rem] bg-white shadow-[0_16px_36px_rgba(11,61,145,0.08)]">
          <div className="grid h-full gap-0 md:grid-cols-[minmax(0,1fr)_minmax(18rem,0.48fr)]">
            <div className="p-6 sm:p-8">
              <p className="text-sm font-bold uppercase tracking-[0.24em] text-[var(--primary)]">Request a Quote</p>
              <h2 className="mt-3 text-3xl font-black text-[var(--primary-deep)]">Get the best solution for your business</h2>
              <div className="mt-5 grid gap-3">
                {[
                  "Best pricing for bulk and contract supply",
                  "Wide range of cleaning and hygiene products",
                  "Quick response from sales and operations",
                  "Expert support for product selection"
                ].map((item) => (
                  <div key={item} className="rounded-[0.95rem] border border-[var(--border)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-semibold text-[var(--foreground)]">
                    {item}
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <ButtonLink href="/request-quotation" className="bg-[var(--accent)] text-[var(--primary-deep)] shadow-none hover:bg-[#ffd84f]">
                  Request a Quote
                </ButtonLink>
              </div>
            </div>
            <div className="relative min-h-[24rem] bg-black md:min-h-full">
              <Image
                src="/people/request-a-quote-main-image.png"
                alt="Request a Quote Bhavy Traders"
                fill
                className="object-contain object-center"
                sizes="(max-width: 768px) 100vw, 34vw"
              />
            </div>
          </div>
        </section>
      </AnimatedSection>

      <AnimatedSection>
        <BrandStrip />
      </AnimatedSection>

      <AnimatedSection>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-[var(--primary)]">Featured Products</p>
            <h2 className="mt-2 text-3xl font-black text-[var(--primary-deep)]">Popular industrial and hygiene products</h2>
          </div>
          <Link href="/products" className="rounded-[0.85rem] border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--primary)]">
            View All Products
          </Link>
        </div>
        <div className="mt-7 grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
          {featuredProducts.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </AnimatedSection>

      <AnimatedSection className="grid gap-4 lg:grid-cols-3">
        {[
          {
            title: "Need Bulk Order?",
            text: "Get best prices for bulk requirements",
            cta: "Contact Now",
            href: "/bulk-order"
          },
          {
            title: "Need Help?",
            text: `Talk to our experts at ${company.phone}`,
            cta: "Call Now",
            href: "/contact"
          },
          {
            title: "Request a Quote",
            text: "Get quotation for your business needs",
            cta: "Request Now",
            href: "/request-quotation"
          }
        ].map((item) => (
          <div key={item.title} className="rounded-[1.35rem] bg-[var(--primary-deep)] px-6 py-6 text-white shadow-[0_20px_45px_rgba(7,28,70,0.18)]">
            <p className="text-lg font-black">{item.title}</p>
            <p className="mt-2 text-sm text-white/72">{item.text}</p>
            <div className="mt-5">
              <ButtonLink href={item.href} className="bg-[var(--accent)] text-[var(--primary-deep)] shadow-none hover:bg-[#ffd84f]">
                {item.cta}
              </ButtonLink>
            </div>
          </div>
        ))}
      </AnimatedSection>
    </div>
  );
}

export {
  Home as default
};
