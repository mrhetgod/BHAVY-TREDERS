"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { brandProfiles } from "@/lib/site-data";

function BrandStrip() {
  const marquee = [...brandProfiles, ...brandProfiles].filter((brand) => brand.logoPath);

  return (
    <div className="overflow-hidden rounded-[1.8rem] border border-[var(--border)] bg-white py-6 shadow-[0_18px_36px_rgba(11,61,145,0.08)]">
      <div className="px-5 pb-5 text-center">
        <p className="text-sm font-bold uppercase tracking-[0.28em] text-[var(--muted)]">Our Trusted Brands</p>
      </div>
      <motion.div
        className="flex min-w-max gap-5 px-5"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 32, ease: "linear", repeat: Number.POSITIVE_INFINITY }}
      >
        {marquee.map((brand, index) => (
          <Link
            href={`/brands/${brand.slug}`}
            key={`${brand.slug}-${index}`}
            className="flex h-28 w-64 items-center justify-center rounded-[1.05rem] border border-[var(--border)] bg-white px-5 shadow-[0_10px_22px_rgba(11,61,145,0.06)]"
          >
            <Image
              src={brand.logoPath}
              alt={brand.name}
              width={170}
              height={72}
              style={{ width: "auto", height: "auto" }}
              className="max-h-20 w-auto max-w-[13rem] object-contain"
            />
          </Link>
        ))}
      </motion.div>
    </div>
  );
}

export {
  BrandStrip
};
