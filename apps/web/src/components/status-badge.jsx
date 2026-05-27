import { cn } from "@/lib/utils";

function StatusBadge({ value, className }) {
  const normalized = value.toLowerCase();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
        normalized.includes("paid") || normalized.includes("delivered") || normalized.includes("active") || normalized.includes("completed") || normalized.includes("complete") || normalized.includes("resolved")
          ? "bg-emerald-100 text-emerald-700"
          : normalized.includes("processing") || normalized.includes("in progress")
            ? "bg-amber-100 text-amber-700"
            : normalized.includes("shipped")
              ? "bg-sky-100 text-sky-700"
              : normalized.includes("pending") || normalized.includes("awaiting")
                ? "bg-orange-100 text-orange-700"
                : normalized.includes("cancel") || normalized.includes("refund") || normalized.includes("risk")
                  ? "bg-rose-100 text-rose-700"
                  : "bg-[var(--surface-soft)] text-[var(--primary)]",
        className
      )}
    >
      {value}
    </span>
  );
}

export {
  StatusBadge
};
