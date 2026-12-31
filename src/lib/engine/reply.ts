import { amount, dateKey } from "./contradictions";
import { DECISIONS } from "./decisions";
import { analyse, type Suggestions } from "./analyse";
import { activePoints, type BriefState, type Question } from "./unlock";
import type { DecisionId, Point } from "./types";
import { findVague, HEDGE } from "./vague";

/** One change the reply would make. Nothing is applied until the user accepts it. */
export interface ReplyChange {
  id: string;
  decision: DecisionId;
  point: Point;
  /** "answers" settles an open point, "adds" is new, "changes" disagrees with something already confirmed. */
  kind: "answers" | "adds" | "changes";
  /** Points this would replace. */
  replaces: string[];
  previous?: string;
}

export interface ReplyReview {
  changes: ReplyChange[];
  /** Answers that still leave the question open, with the reason. */
  stillOpen: { quote: string; reason: string; decision?: DecisionId }[];
}

const NON_ANSWER = /^(not sure|don'?t know|no idea|idk|later|will (tell|confirm|let you know).*|you decide|up to you|anything|as you (like|wish)|whatever.*|pata nahi|baad mein.*|dekhte hain|jaisa aapko theek lage|-+|n\/?a|\?+)[.!]*$/i;
const YES_NO = /^(yes|yeah|yep|yup|ok|okay|sure|no|nope|haan|han|ji|nahi|nahin)[.!, ]*$/i;
/** Questions where a plain yes or no is a real answer. */
const YES_NO_OK: DecisionId[] = ["hosting", "brand"];

interface Numbered {
  n: number;
  start: number;
  end: number;
}

/** Find answers written as "1. ...", "2) ..." or "Q3: ...". */
export function numberedAnswers(text: string): Numbered[] {
  const marks = [...text.matchAll(/(^|\n|\s)(?:q|ans(?:wer)?|a)?\s*(\d{1,2})\s*[.):\-]\s+(?=\S)/gi)].map((m) => ({
    n: Number(m[2]),
    at: m.index + m[1].length,
    start: m.index + m[0].length,
  }));
  // Keep only marks that count upwards, so "5. 10 pages" or a stray "2." does not break the list.
  const ordered = marks.filter((m, i) => m.n >= 1 && m.n <= 9 && marks.slice(0, i).every((p) => p.n < m.n));
  if (!ordered.length || ordered[0].at > 40) return [];
  return ordered.map((m, i) => {
    let end = ordered[i + 1]?.at ?? text.length;
    while (end > m.start && /\s/.test(text[end - 1])) end--;
    return { n: m.n, start: m.start, end };
  });
}

/**
 * Read a client's reply against the open questions.
 * Numbered answers are matched to the numbered questions that were sent.
 * Everything else goes through the same four checks as the first message.
 */
export function reviewReply(text: string, asked: Question[], state: BriefState, ai: Suggestions | null): ReplyReview {
  const changes: ReplyChange[] = [];
  const stillOpen: ReplyReview["stillOpen"] = [];
  const active = activePoints(state);
  const covered: { start: number; end: number }[] = [];

  const propose = (decision: DecisionId, point: Point, direct: boolean) => {
    const mine = active.filter((p) => p.decision === decision);
    const open = mine.filter((p) => p.label === "unclear" && state.edits[p.id] === undefined);
    const confirmed = mine.filter((p) => p.label === "confirmed" && !p.excluded);
    const clash = clashes(decision, point, confirmed, state);
    const many = decision === "features" || decision === "pages";
    const settled = !open.length && (confirmed.length > 0 || state.added.some((a) => a.decision === decision));
    if (clash) {
      changes.push({ id: point.id, decision, point, kind: "changes", replaces: [clash.id, ...open.map((p) => p.id)], previous: state.edits[clash.id] ?? clash.quote });
    } else if (settled && !direct && !many) {
      const same = confirmed.some((p) => p.quote.toLowerCase() === point.quote.toLowerCase());
      if (!same) changes.push({ id: point.id, decision, point, kind: "adds", replaces: [] });
    } else if (settled && many) {
      changes.push({ id: point.id, decision, point, kind: "adds", replaces: [] });
    } else {
      // For features, only a direct answer settles an earlier "maybe".
      const replaces = decision === "features" && !direct ? [] : open.map((p) => p.id);
      changes.push({ id: point.id, decision, point, kind: "answers", replaces });
    }
  };

  const make = (decision: DecisionId, start: number, end: number): Point => {
    const quote = text.slice(start, end);
    return { id: `reply-${decision}-${start}-${end}-${hash(text)}`, decision, value: quote, quote, start, end, source: "reply", label: "confirmed" };
  };

  for (const a of numberedAnswers(text)) {
    const q = asked[a.n - 1];
    if (!q || a.end <= a.start) continue;
    const quote = text.slice(a.start, a.end);
    if (q.decisions.length > 1) continue; // the closing question covers several decisions, so read it by topic
    covered.push(a);
    const decision = q.decisions[0];
    const vague = findVague(quote);
    const vagueAll = vague.some((v) => v.decision === decision && v.end - v.start >= quote.replace(/[.!]+$/, "").length * 0.6);
    if (NON_ANSWER.test(quote.trim())) stillOpen.push({ quote, decision, reason: "This does not answer the question yet." });
    else if (YES_NO.test(quote.trim()) && !YES_NO_OK.includes(decision)) stillOpen.push({ quote, decision, reason: "A yes or no is not enough here, so ask again." });
    else if (vagueAll) stillOpen.push({ quote, decision, reason: vague[0].reason });
    else if (HEDGE.test(quote)) stillOpen.push({ quote, decision, reason: "The client is still deciding." });
    else propose(decision, make(decision, a.start, a.end), true);
  }

  const read = analyse(text, ai, "reply");
  const inside = (p: { start: number; end: number }) => covered.some((c) => p.start < c.end && p.end > c.start);
  for (const p of read.points) {
    if (p.decision === "project" || inside(p)) continue;
    if (p.label === "unclear") {
      stillOpen.push({ quote: p.quote, decision: p.decision, reason: p.reason ?? "This is still open." });
      continue;
    }
    propose(p.decision, { ...p, id: `${p.id}-${hash(text)}` }, false);
  }
  return { changes, stillOpen };
}

function clashes(decision: DecisionId, point: Point, confirmed: Point[], state: BriefState): Point | undefined {
  const words = (p: Point) => state.edits[p.id] ?? p.quote;
  if (decision === "deadline") return confirmed.find((p) => dateKey(words(p)) !== dateKey(point.quote));
  if (decision === "budget") return confirmed.find((p) => amount(words(p)) !== null && amount(point.quote) !== null && amount(words(p)) !== amount(point.quote));
  return undefined;
}

/** Apply the changes the user accepted. Earlier wording is removed from the brief, not rewritten. */
export function applyReply(state: BriefState, accepted: ReplyChange[]): BriefState {
  const replaced = new Set(accepted.flatMap((c) => c.replaces));
  const decided = new Set(accepted.filter((c) => c.kind !== "adds").map((c) => c.decision));
  const fresh = accepted.map((c) => c.point).filter((p) => !state.points.some((q) => q.id === p.id));
  return {
    ...state,
    points: [...state.points, ...fresh],
    removed: [...new Set([...state.removed, ...replaced])],
    settled: [...new Set([...state.settled, ...state.contradictions.filter((k) => decided.has(k.decision) && k.decision !== "features").map((k) => k.id)])],
    notNeeded: state.notNeeded.filter((d) => !accepted.some((c) => c.decision === d)),
  };
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export const decisionName = (d: DecisionId) => DECISIONS[d].name;
