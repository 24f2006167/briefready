import { DECISION_LIST } from "./decisions";
import type { DecisionId, Label } from "./types";
import { activePoints, notApplicable, openItems, workLines, type BriefState, type Question } from "./unlock";

export const TBC = "To be confirmed";

export type RowLabel = Label | "edited" | "added" | "not-needed";

export interface BriefRow {
  /** Point id, added-line id, or `open-<decision>` for a gap. */
  id: string;
  decision: DecisionId;
  name: string;
  text: string;
  label: RowLabel;
  /** The client's words behind this row. */
  quote?: string;
  source?: "request" | "reply";
  start?: number;
  end?: number;
  reason?: string;
  excluded?: boolean;
}

/** Every line of the brief, in a fixed order. An open decision always gets a row. */
export function briefRows(s: BriefState): BriefRow[] {
  const active = activePoints(s);
  const open = openItems(s);
  const na = notApplicable(active);
  const rows: BriefRow[] = [];
  for (const d of DECISION_LIST) {
    if (na.includes(d.id)) continue;
    const item = open.find((o) => o.decision === d.id);
    for (const p of active.filter((x) => x.decision === d.id)) {
      const base = { id: p.id, decision: d.id, name: p.excluded && p.label === "confirmed" ? "Not included" : d.name, quote: p.quote, source: p.source, start: p.start, end: p.end, excluded: p.excluded };
      const edit = s.edits[p.id];
      const stillOpen = !!item?.points.includes(p);
      if (edit !== undefined) rows.push({ ...base, text: edit, label: "edited" });
      else if (p.label === "confirmed" || !stillOpen) rows.push({ ...base, text: p.value, label: "confirmed" });
      else rows.push({ ...base, text: TBC, label: "unclear", reason: p.reason });
    }
    for (const a of s.added.filter((x) => x.decision === d.id)) {
      rows.push({ id: a.id, decision: d.id, name: d.name, text: a.value, label: "added" });
    }
    if (s.notNeeded.includes(d.id)) {
      rows.push({ id: `not-needed-${d.id}`, decision: d.id, name: d.name, text: "Not needed", label: "not-needed" });
    } else if (item?.label === "missing") {
      rows.push({ id: `open-${d.id}`, decision: d.id, name: d.name, text: TBC, label: "missing" });
    }
  }
  return rows;
}

function note(r: BriefRow): string {
  if (r.label === "confirmed") return r.source === "reply" ? "client's reply" : "client's words";
  if (r.label === "edited") return "edited by us";
  if (r.label === "added") return "added by us";
  if (r.label === "unclear") return `client wrote “${r.quote}”`;
  return "";
}

const sentence = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function briefAsText(s: BriefState, markdown = false): string {
  const rows = briefRows(s);
  const lines = workLines(s);
  const b = (t: string) => (markdown ? `**${t}**` : t);
  const h = (t: string) => (markdown ? `## ${t}` : t.toUpperCase());
  const out: string[] = [markdown ? "# Project brief (draft)" : "PROJECT BRIEF (DRAFT)", ""];
  for (const r of rows) {
    const n = note(r);
    out.push(`- ${b(`${r.name}:`)} ${sentence(r.text)}${n ? ` (${n})` : ""}`);
  }
  if (lines.length) {
    out.push("", h("Deliverables checklist"), "");
    for (const l of lines) {
      const wait = l.waitingFor.map((d) => DECISION_LIST.find((x) => x.id === d)!.name.toLowerCase());
      out.push(`${markdown ? "- [ ]" : "[ ]"} ${sentence(l.text)}${wait.length ? ` (waiting for: ${wait.join(", ")})` : ""}`);
    }
  }
  return out.join("\n") + "\n";
}

export function questionsAsText(questions: Question[]): string {
  if (!questions.length) return "";
  return (
    "Hi! Thanks for your message. To give you the right price and date, could you please answer these?\n\n" +
    questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n") +
    "\n\nThank you!"
  );
}
