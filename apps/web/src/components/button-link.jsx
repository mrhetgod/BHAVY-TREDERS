import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

function ButtonLink({
  href,
  children,
  variant = "primary",
  className
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-[0.25rem] px-5 py-3 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5",
        variant === "primary"
          ? "bg-black text-white shadow-[0_12px_28px_rgba(0,0,0,0.16)] hover:bg-black/85"
          : "border border-black/15 bg-white text-black hover:border-black hover:text-black",
        className
      )}
    >
      {children}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export {
  ButtonLink
};
