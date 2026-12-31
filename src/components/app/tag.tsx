import type { RowLabel } from "@/lib/engine/brief";
import { cn } from "@/lib/utils";

const STYLES: Record<RowLabel, [string, string]> = {
  confirmed: ["Confirmed", "bg-mint text-ink"],
  unclear: ["Unclear", "bg-sun text-ink"],
  missing: ["Missing", "border-2 border-dashed border-alarm text-alarm"],
  edited: ["Edited by you", "bg-secondary text-ink"],
  added: ["Added by you", "bg-secondary text-ink"],
  "not-needed": ["Not needed", "bg-secondary text-ink"],
};

export function Tag({ label, children }: { label: RowLabel; children?: React.ReactNode }) {
  const [name, style] = STYLES[label];
  return <span className={cn("inline-flex shrink-0 items-center rounded px-2 py-0.5 text-[13px] font-bold whitespace-nowrap", style)}>{children ?? name}</span>;
}
