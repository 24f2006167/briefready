import { HAS_DATE } from "./decisions";
import type { Contradiction, DecisionId, Point } from "./types";

const NO_RUSH = /\b(no rush|no hurry|whenever)\b/i;
const MILESTONE = /\b(draft|demo|preview|first version|beta|phase|meeting|call|opens?|opening|event|start)\b/i;

/** Topics that can be both asked for and ruled out. */
const TOPICS: RegExp[] = [
  /\b(log ?in|sign ?in|sign ?up|accounts?|registration|register)\b/i,
  /\bblog\b/i,
  /\b(pay(ments?)?|upi|razorpay|stripe|cards?)\b/i,
  /\b(orders?|ordering|shop|cart|buy)\b/i,
  /\b(book|bookings?|appointments?|reservations?)\b/i,
  /\breviews?\b/i,
  /\bgallery\b/i,
  /\bchat(bot)?\b/i,
  /\b(contact|enquiry) form\b/i,
  /\bnewsletter\b/i,
];

const NUMBERS: Record<string, number> = { single: 1, one: 1, ek: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, five: 5, paanch: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

function pageCount(q: string): number | null {
  const m = /\b(\d+|single|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|paanch)[\s-]*(web\s*)?(pages?|screens?|pager)\b/i.exec(q);
  return m ? (NUMBERS[m[1].toLowerCase()] ?? Number(m[1])) : null;
}

export function amount(q: string): number | null {
  if (/\d\s*(-|to|–)\s*\d/.test(q)) return null; // a range is one answer
  const m = /(\d[\d,.]*)\s*(k|lakhs?|lacs?|crores?|hazaar|hazar)?\b/i.exec(q);
  if (!m) return null;
  const n = parseFloat(m[1].replace(/,/g, ""));
  const unit = (m[2] ?? "").toLowerCase();
  const by = /^(k|haz)/.test(unit) ? 1e3 : /^la/.test(unit) ? 1e5 : /^cr/.test(unit) ? 1e7 : 1;
  return Number.isFinite(n) ? n * by : null;
}

export function dateKey(q: string): string {
  const m = HAS_DATE.exec(q);
  return (m ? m[0] : q)
    .toLowerCase()
    .replace(/\b(by|before|on|until|till|the|in|within|about|around|of|tak|se|pehle|for|this)\b/g, "")
    .replace(/(\d)(st|nd|rd|th)\b/g, "$1")
    .replace(/[^\p{L}\p{N}/]+/gu, " ")
    .trim();
}

export function findContradictions(points: Point[]): Contradiction[] {
  const out: Contradiction[] = [];
  const pair = (decision: DecisionId, a: Point, b: Point) => {
    const [x, y] = a.start <= b.start ? [a, b] : [b, a];
    out.push({
      id: `rule-${x.start}-${y.start}`,
      decision,
      a: { quote: x.quote, start: x.start },
      b: { quote: y.quote, start: y.start },
      question: `You wrote “${x.quote}” and also “${y.quote}”. Which one is right?`,
      origin: "rule",
    });
  };
  const of = (d: DecisionId) => points.filter((p) => p.decision === d);

  // Rush and no rush, or no rush and a fixed date
  const times = of("deadline");
  const calm = times.find((p) => NO_RUSH.test(p.quote));
  const pressing = times.find((p) => !NO_RUSH.test(p.quote) && (p.why === "vague" || HAS_DATE.test(p.quote)));
  if (calm && pressing) pair("deadline", calm, pressing);

  // Two different final dates
  const dates = times.filter((p) => p.why !== "vague" && HAS_DATE.test(p.quote) && !MILESTONE.test(p.quote));
  const other = dates.find((p) => dateKey(p.quote) !== dateKey(dates[0].quote));
  if (!(calm && pressing) && other) pair("deadline", dates[0], other);

  // Two different budgets
  const money = of("budget").filter((p) => amount(p.quote) !== null);
  const second = money.find((p) => amount(p.quote) !== amount(money[0].quote));
  if (second) pair("budget", money[0], second);

  // Two different page counts
  const pages = points.filter((p) => pageCount(p.quote) !== null && p.why !== "vague");
  const pages2 = pages.find((p) => pageCount(p.quote) !== pageCount(pages[0].quote));
  if (pages2) pair("pages", pages[0], pages2);

  // "No online payment, they pay at the desk" agrees with itself.
  const OFFLINE = /\b(cash|cod|desk|counter|pickup|on delivery|in person|at the (shop|store|venue|door))\b/i;
  // The same thing asked for and ruled out
  const wanted = points.filter((p) => ["features", "payments", "pages"].includes(p.decision));
  for (const topic of TOPICS) {
    const no = wanted.find((p) => p.excluded && topic.test(p.quote));
    const yes = no && wanted.find((p) => !p.excluded && p.why !== "vague" && topic.test(p.quote) && !(no.decision === "payments" && OFFLINE.test(p.quote)));
    if (no && yes && !out.some((k) => k.a.start === Math.min(no.start, yes.start) && k.b.start === Math.max(no.start, yes.start))) {
      pair(no.decision, no, yes);
    }
  }
  return out;
}
