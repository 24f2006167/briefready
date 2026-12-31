import { DECISION_LIST, DECISIONS } from "./decisions";
import type { Contradiction, DecisionId, Label, Point } from "./types";

/** A value the user typed. It is never shown as confirmed by the client. */
export interface AddedLine {
  id: string;
  decision: DecisionId;
  value: string;
}

export interface BriefState {
  points: Point[];
  contradictions: Contradiction[];
  /** The user's wording for a point, by point id. */
  edits: Record<string, string>;
  added: AddedLine[];
  /** Points the user removed. */
  removed: string[];
  /** Decisions the user marked as not needed for this project. */
  notNeeded: DecisionId[];
  /** Contradictions the user settled. */
  settled: string[];
}

/** Some decisions make no sense for a logo or a poster. */
const NOT_A_SITE = /\b(logo|brochure|poster|banner|flyer|video)\b/i;
const IS_SITE = /\b(site|website|web|app|application|store|shop|portal|dashboard|page|portfolio|platform|system|chatbot)\b/i;
export function notApplicable(points: Point[]): DecisionId[] {
  const project = points.find((p) => p.decision === "project");
  return project && NOT_A_SITE.test(project.quote) && !IS_SITE.test(project.quote) ? ["pages", "features", "payments", "hosting"] : [];
}

const SELLS = /\b(orders?|ordering|buy|shop|store|sell|book|bookings?|reserv\w*|checkout|cart|subscri\w*|donat\w*|tickets?|membership|e-?commerce|rent)\b/i;
const NEEDS_CONTENT =
  /\b(menu|gallery|catalog(ue)?|products?|orders?|ordering|buy|shop|store|cart|portfolio|projects?|case stud\w*|testimonials?|reviews?|blog|news|courses?|lessons?|price list|pricing|offers?|faq|photos?|pictures?|images?|videos?|events?|packages|rooms?|listings?|team|about|e-?commerce)\b/i;

export interface OpenItem {
  decision: DecisionId;
  label: Exclude<Label, "confirmed">;
  points: Point[];
  contradictions: Contradiction[];
}

export const activePoints = (s: BriefState) => s.points.filter((p) => !s.removed.includes(p.id));

/** Check 4, coverage: every decision with no answer, or with an answer that is not settled. */
export function openItems(s: BriefState): OpenItem[] {
  const active = activePoints(s);
  const skip = new Set<DecisionId>([...s.notNeeded, ...notApplicable(active)]);
  const items: OpenItem[] = [];
  for (const d of DECISION_LIST) {
    if (skip.has(d.id)) continue;
    const mine = active.filter((p) => p.decision === d.id);
    const conflicts = s.contradictions.filter((k) => k.decision === d.id && !s.settled.includes(k.id));
    const unclear = mine.filter((p) => p.label === "unclear" && s.edits[p.id] === undefined && !(p.why === "conflict" && conflicts.length === 0));
    if (unclear.length || conflicts.length) {
      items.push({ decision: d.id, label: "unclear", points: unclear, contradictions: conflicts });
      continue;
    }
    const answered = mine.some((p) => p.label === "confirmed" || s.edits[p.id] !== undefined || p.why === "conflict") || s.added.some((a) => a.decision === d.id);
    if (!answered) items.push({ decision: d.id, label: "missing", points: [], contradictions: [] });
  }
  return items;
}

export interface WorkLine {
  id: string;
  decision: DecisionId;
  text: string;
  /** Open decisions that hold this line up. Empty means ready to start. */
  waitingFor: DecisionId[];
}

const WORK: DecisionId[] = ["project", "pages", "features", "payments", "deadline", "brand"];

/** The deliverables, each linked to the open decisions that hold it up. */
export function workLines(s: BriefState, open = openItems(s)): WorkLine[] {
  const openSet = new Set(open.map((o) => o.decision));
  const active = activePoints(s);
  const settledConflict = (p: Point) => p.why === "conflict" && !open.some((o) => o.decision === p.decision && o.points.includes(p));
  const lines = [
    ...active
      .filter((p) => WORK.includes(p.decision) && !p.excluded && (p.label === "confirmed" || s.edits[p.id] !== undefined || settledConflict(p)))
      .map((p) => ({ id: p.id, decision: p.decision, text: s.edits[p.id] ?? p.value })),
    ...s.added.filter((a) => WORK.includes(a.decision)).map((a) => ({ id: a.id, decision: a.decision, text: a.value })),
  ];
  const sells = lines.some((l) => (l.decision === "features" || l.decision === "project") && SELLS.test(l.text));

  const holds = (l: { decision: DecisionId; text: string }): DecisionId[] => {
    switch (l.decision) {
      case "project":
        return ["pages", "style", "features", "project"];
      case "features": {
        const out: DecisionId[] = [];
        if (NEEDS_CONTENT.test(l.text)) out.push("content");
        if (SELLS.test(l.text)) out.push("payments");
        return out;
      }
      case "pages":
        return ["pages", "content"];
      case "deadline":
        return ["deadline", "content", "pages", "features", "hosting", ...(sells ? (["payments"] as const) : [])];
      default:
        return [l.decision];
    }
  };
  return lines.map((l) => ({ ...l, waitingFor: holds(l).filter((d) => openSet.has(d)) }));
}

export interface Question {
  id: string;
  text: string;
  decisions: DecisionId[];
  /** Ids of the lines this answer helps to unlock. */
  unlocks: string[];
}

export const MAX_QUESTIONS = 7;

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")}${xs.length > 2 ? "," : ""} and ${xs[xs.length - 1]}`);
const quoted = (ps: Point[]) => list(ps.slice(0, 3).map((p) => `“${p.quote}”`));

function questionText(o: OpenItem, sells: boolean, dates: Point[]): string {
  if (o.contradictions.length) return o.contradictions[0].question;
  const vague = o.points.filter((p) => p.why === "vague");
  const hedged = o.points.filter((p) => p.why !== "vague");
  if (o.label === "missing") {
    if (o.decision === "payments" && !sells) return "Will anyone need to pay through it? If yes, how?";
    return DECISIONS[o.decision].question;
  }
  const parts: string[] = [];
  if (vague.length && o.decision === "deadline" && dates.length) {
    parts.push(`You said ${quoted(dates)} and also ${quoted(vague)}. What is the exact latest date?`);
  } else if (vague.length) {
    const q = quoted(vague);
    parts.push(
      {
        style: `Which two or three websites look ${q} to you?`,
        deadline: `You said ${q}. What is the latest date you need it by?`,
        pages: `You mentioned ${q}. Which pages exactly?`,
        features: `You wrote ${q}. Which features do you need from that?`,
      }[o.decision as string] ?? `You said ${q}. Can you be more specific?`,
    );
  }
  if (hedged.length) {
    const q = quoted(hedged);
    const notYet = hedged.some((p) => p.reason?.includes("does not have"));
    if (notYet) parts.push(`You said ${q}. Should we arrange this, or will you?`);
    else if (o.decision === "features") parts.push(`You mentioned ${q} as a maybe. Should we include ${hedged.length > 1 ? "them" : "it"}?`);
    else parts.push(`You mentioned ${q}, but it sounded undecided. What is your final choice?`);
  }
  return parts.join(" ");
}

export interface Plan {
  open: OpenItem[];
  lines: WorkLine[];
  ready: number;
  questions: Question[];
  /** Open points that did not fit in the short list. */
  held: number;
  /** Lines ready once the first `after` questions are answered. */
  next: { after: number; ready: number } | null;
}

/** Unlock order: ask first about whatever holds up the most lines. Ties go to the bigger effect on price. */
export function buildPlan(s: BriefState): Plan {
  const open = openItems(s);
  const lines = workLines(s, open);
  const sells = lines.some((l) => SELLS.test(l.text) && (l.decision === "features" || l.decision === "project"));
  const unlocks = (d: DecisionId) => lines.filter((l) => l.waitingFor.includes(d)).map((l) => l.id);

  // Nothing else can be judged until we know what is being made.
  const first = (q: Question) => Number(q.id === "project");
  // Payment only affects the price when something is being sold.
  const rank = (q: Question) => (q.id === "payments" && !sells ? 11 : DECISIONS[q.decisions[0]].priceRank);

  const dates = activePoints(s).filter((p) => p.decision === "deadline" && p.label === "confirmed");
  const main: Question[] = open
    .filter((o) => !DECISIONS[o.decision].closing || o.contradictions.length)
    .map((o) => ({ id: o.decision, text: questionText(o, sells, dates), decisions: [o.decision], unlocks: unlocks(o.decision) }))
    .sort((a, b) => first(b) - first(a) || b.unlocks.length - a.unlocks.length || rank(a) - rank(b));

  const closing = open.filter((o) => DECISIONS[o.decision].closing && !o.contradictions.length);
  const room = MAX_QUESTIONS - (closing.length ? 1 : 0);
  const questions = main.slice(0, room);
  if (closing.length) {
    const asks = closing.map((o) =>
      o.decision === "budget" && o.points.length ? `what amount ${quoted(o.points)} means to you` : DECISIONS[o.decision].question,
    );
    questions.push({ id: "closing", text: `Before we start, please also tell us ${list(asks)}.`, decisions: closing.map((o) => o.decision), unlocks: [] });
  }

  const readyWithout = (answered: Set<DecisionId>) => lines.filter((l) => l.waitingFor.every((d) => answered.has(d))).length;
  const ready = readyWithout(new Set());
  let next: Plan["next"] = null;
  for (let n = 1; n <= questions.length; n++) {
    const after = readyWithout(new Set(questions.slice(0, n).flatMap((q) => q.decisions)));
    // Show the first two answers when they help, otherwise the first step that does.
    if (after > ready && (n >= 2 || questions.length === 1 || after === lines.length)) {
      next = { after: n, ready: after };
      break;
    }
  }
  return { open, lines, ready, questions, held: Math.max(0, main.length - room), next };
}
