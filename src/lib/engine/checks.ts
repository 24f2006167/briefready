import { DECISIONS } from "./decisions";
import { findContradictions } from "./contradictions";
import { addedWords, clauses, findQuote, plainQuotes, type Span } from "./text";
import type { Analysis, Candidate, Contradiction, Point, PointSource, Rejection } from "./types";
import { findVague, HEDGE, NEGATION, OTHER_DATE } from "./vague";

const NOT_NEGATION = /\b(no later than|not only|no more than|don'?t forget|no rush|no hurry|no worries|no problem|not sure)\b/i;
const NOT_YET = /\b(do not|don'?t|haven'?t|have not|no|nahi|nahin)\b[^.,;]*\b(have|got|yet|logo|photos?|pictures?|images?|domain|hosting|content|text|hai|hain)\b/i;

/** "HR approves each request" is something the product does, not who signs off our work. */
const APPROVES_SOMETHING_ELSE = /\bapprov\w*\s+((each|every|the|all|new|their|any)\s+)*(requests?|leaves?|orders?|applications?|users?|bookings?|posts?|comments?|members?|listings?|expenses?|payments?)\b/i;

/** "We sell handmade bags" is background and "the menu is old" is a complaint. Neither asks for a feature. */
const NOT_ASKED_FOR = /^(we|i) (sell|run|own|make|are|offer|have been|started|bake|teach)\b|\b(is|are|looks?|feels?|seems?) (very |too |so |really |quite )?(old|outdated|broken|slow|ugly|bad|confusing|messy)\b|\bfinds? (it|this|that) (hard|difficult|confusing|tricky)\b/i;

/** The clause that holds a span, widened by a neighbour that is only a hedge, such as "if possible,". */
function contextOf(text: string, span: Span) {
  const all = clauses(text);
  const i = all.findIndex((c) => c.start <= span.start && c.end >= span.start);
  if (i < 0) return { start: span.start, end: span.end, text: text.slice(span.start, span.end), hedged: false };
  const c = all[i];
  const onlyHedge = (n?: { text: string }) => !!n && HEDGE.test(n.text) && n.text.replace(HEDGE, "").trim() === "";
  return { ...c, hedged: HEDGE.test(c.text) || onlyHedge(all[i - 1]) || onlyHedge(all[i + 1]) };
}

const overlap = (a: Span, b: Span) => Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));

export interface CheckOptions {
  source?: PointSource;
  aiContradictions?: { a: string; b: string }[];
}

/**
 * The four checks. The AI's opinion about what is "confirmed" is never asked for or used:
 *   1. Quote check:      are these words really in the message?
 *   2. Value check:      does the point add anything to those words, or change the topic?
 *   3. Vague-word check: does the wording leave the answer open?
 *   4. Coverage check:   which of the 12 decisions are still open? (see unlock.ts)
 */
export function runChecks(text: string, candidates: Candidate[], options: CheckOptions = {}): Analysis {
  const source = options.source ?? "request";
  const rejections: Rejection[] = [];
  const points: Point[] = [];
  const plain = plainQuotes(text);
  const vague = findVague(plain).map((v) => ({ ...v, quote: text.slice(v.start, v.end) }));

  for (const c of candidates) {
    const decision = DECISIONS[c.decision];
    const reject = (check: Rejection["check"], reason: string) =>
      rejections.push({ value: c.value, quote: c.quote, decision: c.decision, check, reason });

    // 1. Quote check
    const found = findQuote(text, c.quote);
    if (!found) {
      reject("quote", "These words are not in the client's message.");
      continue;
    }
    const span: Span = { ...found };

    // Vague words at the edges are not part of the fact: "modern website" becomes "website".
    if (c.decision === "features" || c.decision === "project") {
      for (let changed = true; changed; ) {
        changed = false;
        for (const v of vague) {
          if (v.start === span.start && v.end < span.end) {
            span.start = v.end;
            changed = true;
          } else if (v.end === span.end && v.start > span.start) {
            span.end = v.start;
            changed = true;
          }
        }
        while (span.start < span.end && /[\s,]/.test(text[span.start])) span.start++;
        while (span.end > span.start && /[\s,]/.test(text[span.end - 1])) span.end--;
      }
    }
    if (vague.some((v) => v.start <= span.start && v.end >= span.end)) continue;
    let quote = text.slice(span.start, span.end);

    // 2. Value check: the topic first, then any added words.
    const words = plainQuotes(quote);
    if (!decision.cue.test(words) || (c.decision === "approvals" && APPROVES_SOMETHING_ELSE.test(words))) {
      reject("topic", `The quote does not mention ${decision.name.toLowerCase()}, so it stays an open question.`);
      continue;
    }
    if (c.decision === "features" && NOT_ASKED_FOR.test(words)) {
      reject("topic", "This describes the client or a problem. It does not ask for a feature.");
      continue;
    }
    const added = addedWords(c.value, quote);
    if (added.length > 0) reject("value", `The client never said “${added.join(" ")}”. We kept their own words.`);

    const ctx = contextOf(plain, span);
    if (c.decision === "deadline" && OTHER_DATE.test(ctx.text)) {
      reject("topic", "This date is about something else, not when the project is due.");
      continue;
    }
    let label: Point["label"] = "confirmed";
    let reason: string | undefined;
    let why: Point["why"];
    let excluded = false;

    const near = plain.slice(ctx.start, Math.max(ctx.end, span.end));
    const neg = NOT_NEGATION.test(near) ? null : NEGATION.exec(near);
    if (neg && c.decision !== "project") {
      const nStart = ctx.start + neg.index;
      const nEnd = nStart + neg[0].length;
      const beside = nStart < span.start ? span.start - nEnd <= 32 : nStart - span.end <= 14;
      if (beside) {
        span.start = Math.min(span.start, nStart);
        span.end = Math.max(span.end, nEnd);
        quote = text.slice(span.start, span.end);
        if (["brand", "content", "hosting"].includes(c.decision) && NOT_YET.test(plainQuotes(quote))) {
          label = "unclear";
          why = "hedged";
          reason = "The client does not have this yet, so agree who will supply it.";
        } else {
          excluded = true;
        }
      }
    }
    if (label === "confirmed" && ctx.hedged && c.decision !== "project") {
      label = "unclear";
      why = "hedged";
      reason = "The client is still deciding.";
      excluded = false;
    }

    points.push({ id: "", decision: c.decision, value: quote, quote, start: span.start, end: span.end, source, label, reason, why, excluded: excluded || undefined });
  }

  const kept = dropRepeats(points);

  // 3. Vague-word check: runs on the raw message, whatever the AI said.
  const seen = new Set<string>();
  for (const v of vague) {
    const key = `${v.decision}:${v.quote.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push({ id: "", decision: v.decision, value: v.quote, quote: v.quote, start: v.start, end: v.end, source, label: "unclear", why: "vague", reason: v.reason });
  }

  kept.sort((a, b) => a.start - b.start || a.end - b.end);
  kept.forEach((p) => (p.id = `${source}-${p.decision}-${p.start}-${p.end}`));

  const contradictions = findContradictions(kept);
  for (const pair of options.aiContradictions ?? []) {
    const extra = checkAiContradiction(text, pair, contradictions);
    if (extra) contradictions.push(extra);
  }
  for (const k of contradictions) {
    for (const p of kept) {
      const hit = (q: { quote: string; start: number }) => overlap(p, { start: q.start, end: q.start + q.quote.length }) > 0;
      if (p.label === "confirmed" && p.decision !== "project" && (hit(k.a) || hit(k.b))) {
        p.label = "unclear";
        p.why = "conflict";
        p.reason = "This disagrees with another part of the message.";
      }
    }
  }
  return { points: kept, contradictions, rejections };
}

/** Facts win over features, and the same words are only reported once. */
function dropRepeats(points: Point[]): Point[] {
  const kept: Point[] = [];
  const len = (p: Point) => p.end - p.start;
  const order = [...points].sort((a, b) => Number(a.decision === "features") - Number(b.decision === "features"));
  for (const p of order) {
    const repeat = kept.some((k) => {
      const share = overlap(k, p) / Math.min(len(k), len(p));
      if (share === 0) return false;
      if (k.decision === p.decision) return true;
      return p.decision === "features" && share >= 0.6;
    });
    if (!repeat) kept.push(p);
  }
  return kept;
}

function checkAiContradiction(text: string, pair: { a: string; b: string }, known: Contradiction[]): Contradiction | null {
  const a = findQuote(text, pair.a);
  const b = findQuote(text, pair.b);
  if (!a || !b || overlap(a, b) > 0) return null;
  const same = known.some((k) =>
    [a, b].some((s) => [k.a, k.b].some((q) => overlap(s, { start: q.start, end: q.start + q.quote.length }) > 0)),
  );
  if (same) return null;
  const qa = text.slice(a.start, a.end);
  const qb = text.slice(b.start, b.end);
  return {
    id: `ai-${a.start}-${b.start}`,
    decision: "features",
    a: { quote: qa, start: a.start },
    b: { quote: qb, start: b.start },
    question: `You wrote “${qa}” and also “${qb}”. Which one is right?`,
    origin: "ai",
  };
}
