import Image from "next/image";
import Link from "next/link";
function BrandLogoCard({ brand }) {
  return <Link
    href={`/brands/${brand.slug}`}
    className="section-frame flex min-h-48 flex-col items-center justify-center rounded-[2rem] p-6 text-center transition hover:-translate-y-1"
  >
      <div className="flex min-h-28 w-full items-center justify-center rounded-[1.6rem] border border-[var(--border)] bg-white px-4 py-5">
        {brand.logoPath ? <Image
      src={brand.logoPath}
      alt={brand.name}
      width={180}
      height={80}
      style={{ width: "auto", height: "auto" }}
      className="max-h-20 w-auto object-contain"
    /> : <p className="text-2xl font-extrabold text-[var(--primary-deep)]">{brand.name}</p>}
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--primary)]">
        View Brand Page
      </p>
      <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{brand.summary}</p>
    </Link>;
}
export {
  BrandLogoCard
};
