import { cn } from "@/lib/utils";

function MetricCard({ label, value, note, className, inverted = false }) {
  return (
    <article
      className={cn(
        "rounded-[1.6rem] border px-5 py-5 shadow-[0_18px_35px_rgba(11,61,145,0.08)]",
        inverted
          ? "border-white/10 bg-white/8 text-white"
          : "border-[var(--border)] bg-white",
        className
      )}
    >
      <p className={cn("text-xs font-semibold uppercase tracking-[0.2em]", inverted ? "text-white/70" : "text-[var(--muted)]")}>
        {label}
      </p>
      <p className={cn("mt-3 text-3xl font-black", inverted ? "text-white" : "text-[var(--primary-deep)]")}>
        {value}
      </p>
      {note ? (
        <p className={cn("mt-2 text-sm", inverted ? "text-white/70" : "text-emerald-700")}>
          {note}
        </p>
      ) : null}
    </article>
  );
}

export {
  MetricCard
};
