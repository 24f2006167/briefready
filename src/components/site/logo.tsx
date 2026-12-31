import { cn } from "@/lib/utils";

/** The mark: a client's message holding one confirmed, one unclear and one missing line. */
export function Mark({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("size-9 shrink-0", className)}>
      <path d="M9 3h22a7 7 0 0 1 7 7v16a7 7 0 0 1-7 7H13l-9.2 4.7A1.2 1.2 0 0 1 2 36.6V10a7 7 0 0 1 7-7z" fill={dark ? "#fff" : "#2a1147"} />
      <rect x="9" y="9.5" width="22" height="4.6" rx="1.4" fill={dark ? "#3ecb87" : "#8ee6b8"} />
      <rect x="9" y="16.6" width="15" height="4.6" rx="1.4" fill={dark ? "#ffc800" : "#ffdf3d"} />
      <path d="M9 26h19" stroke={dark ? "#b8233a" : "#fff"} strokeWidth="3.2" strokeDasharray="4.4 2.9" />
    </svg>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", dark ? "text-white" : "text-ink")}>
      <Mark dark={dark} />
      <span className="font-heading text-[1.75rem] leading-none font-extrabold tracking-tight">BriefReady</span>
    </span>
  );
}
