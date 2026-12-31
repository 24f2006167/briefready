import { DECISIONS } from "./decisions";
import { clauses, plainQuotes, type Span } from "./text";
import type { Candidate, DecisionId } from "./types";
import { HEDGE, NEGATION, OTHER_DATE } from "./vague";

/**
 * Built-in reader. It runs when the AI is unavailable, and it also covers the
 * factual decisions (dates, money, hosting...) when the AI misses one.
 * Like the AI, it only suggests. checks.ts decides.
 */

const PROJECT_NOUN =
  "(?:(?:booking|delivery|food delivery|food ordering|ordering|shopping|fitness|restaurant|bakery|school|college|hospital|clinic|travel|wedding|event|personal|business|company|real estate|hotel|cafe|salon|gym|tutoring|learning|news|blog)\\s+)?(?:web\\s?site|web\\s?app|mobile app|android app|ios app|app(?:lication)?|online (?:store|shop)|e-?commerce (?:site|website|store)|store|landing page|web\\s?page|portal|portfolio(?: (?:site|website))?|dashboard|booking system|management system|site|chatbot|logo|brochure|poster|banner|flyer|video)";
const PROJECT_EN = new RegExp(
  `\\b${PROJECT_NOUN}\\b(?:\\s+for\\s+(?:(?!\\b(?:quickly|quick|asap|soon|that|which|where|with|to|by|before|and|so|because|in|within|using|but|please|maybe)\\b)[^\\s,.;:!?]+\\s*){1,6})?`,
  "i",
);
const PROJECT_HI = new RegExp(`(?:[\\p{L}']+\\s+){1,3}ke liye\\s+(?:ek\\s+)?(?:[\\p{L}]+\\s+(?:s[aie]\\s+)?)?${PROJECT_NOUN}\\b`, "iu");
/** Words that are the project only when nothing clearer is named. */
const PROJECT_OTHER = /\b(?:internal |online |custom )?(?:blog|tool|software|system|platform|crm|bot)\b/i;
const ASKS = /\b(need|want|looking for|build|make|create|develop|design|chahiye|banana|banwana|bana|require|get|have)\b/i;

const FEATURE_NOUN =
  /\b(menu|timings?|fees|prices|rates|delivery|photo wall|work on (?:phones?|mobiles?|tablets?)|mobile[- ]friendly|responsive|gallery|catalog(?:ue)?|products?( list| page)?|contact form|enquiry form|inquiry form|form|booking|bookings|appointments?|reservations?|ordering|orders?|cart|wishlist|log ?in|sign ?up|sign ?in|accounts?|registration|profiles?|search( bar)?|filters?|blog|news(letter)?|reviews?|ratings?|testimonials?|map|location|directions|chat|chatbot|whatsapp( button| chat| link)?|notifications?|reminders?|calendar|schedule|timetable|dashboard|admin( panel)?|reports?|analytics|invoices?|tracking|delivery slots?|price list|pricing|offers?|coupons?|faq|social (media )?links?|instagram( feed)?|events?|tickets?|courses?|lessons?|quiz(zes)?|attendance|certificates?|portfolio|projects?|case stud(y|ies)|downloads?|uploads?|languages?|hindi version|dark mode|donations?|subscriptions?|membership|inventory|stock|leaderboard|voting|polls?|rooms?|packages|listings?)\b/i;
const FEATURE_VERB =
  /\b(shows?|displays?|lists?|order|book|buy|upload|download|search|filter|track|register|subscribe|donate|compare|view|see|browse|manage|add|edit|submit|share|rate|message|reserve|cancel|apply|enrol|enroll|dikhana|dikhani|dikhane|dikhe|read|check|request|dekh|order kar|book kar)\b/i;
const REQUEST_WORD = /\b(should|must|needs?|want|wants|let|lets|allow|allows|can|could|able to|with|that|which|to|include|includes|including|add|have|has|chahiye|sake|sakein|sake[n]?|ho)\b/i;
/** "Members book classes" asks for a feature. "Customers currently order by phone" only describes today. */
const PEOPLE_DO = /^(our |the |my )?(customers?|users?|members?|visitors?|people|students?|patients?|guests?|parents?|clients?|teachers?|staff|admins?|drivers?|sellers?|buyers?)\s+\w+/i;
const HAPPENS_NOW = /\b(now|currently|today|already|at the moment|these days|usually|by (phone|hand)|on (paper|phone)|abhi)\b/i;
const NOT_A_REQUEST =
  /\b(let (me|us) know|tell me|send me|call me|contact me|get back|thanks?|thank you|regards|how much|what would|what will|how long|your (price|quote|rates?)|quotation|can you (send|share|tell|give)|could you (send|share|tell|give)|hope you|we (are|run|own|sell|make|offer) )/i;

const PAGE_LIST = /\bpages?\s*(?::|-|are|like|such as)\s*[^.\n;]+/i;
const PAGE_NAMES = /\b(home|about( us)?)\s*,[^.\n;]*\b(contact( us)?|services|gallery|menu|products|faq|blog)\b/i;
const NEW_SUBJECT = /^(we|i|our|my|it|he|she|they|this|there|so|then|but|please|hum|main|mera|hamara)\b/i;

const LEAD: RegExp[] = [
  /^(maybe|may be|perhaps|possibly|probably|shayad|hey|hi|hello|please|pls|also|then|so|and|plus|with|having|including|includes?|such as|like|where|which|that|a|an|the|some|aur|ek|jisme|usme|isme|usmein|ismein|bas|to|features?:?|need|add)\s+/i,
  /^(it|this|the (site|website|app)|site|website|app|we|i|they|mujhe|hume|hamein|humein|humko|hamko)(\s+also)?(\s+(would|will|should|must|can|could|needs?|has|have|want|wants))?(\s+like)?(\s+to)?(\s+(have|include|be able to))?\s+/i,
  /^(lets?|allows?|enable|help)\s+(our\s+|the\s+)?(customers?|users?|visitors?|people|clients?|guests?|students?|them)\s+(to\s+)?/i,
];
const TRAIL = /\s+(later on|later|baad mein|if possible|hona chahiye|honi chahiye|hone chahiye|bhi chahiye|chahiye|please|pls|too|as well|also|bhi|ho|hai|wagaira|etc)$/i;

function trimSpan(text: string, span: Span): Span {
  let { start, end } = span;
  for (let changed = true; changed; ) {
    changed = false;
    for (const re of LEAD) {
      const m = re.exec(text.slice(start, end));
      if (m && m[0].length < end - start) {
        start += m[0].length;
        changed = true;
      }
    }
  }
  for (let m = TRAIL.exec(text.slice(start, end)); m; m = TRAIL.exec(text.slice(start, end))) end -= m[0].length;
  return { start, end };
}

/** Leave out small joining words at the front of a factual quote. */
function trimFact(text: string, span: Span): Span {
  const m = /^(hey|hi|hello|please|also|and|so|aur|it(?= (should|must|needs? to|has to)\b))\s+/i.exec(text.slice(span.start, span.end));
  return m && m[0].length < span.end - span.start ? trimFact(text, { start: span.start + m[0].length, end: span.end }) : span;
}

const GIVES = /\b(send|provide|give|share|suppl(y|ies)|write|take|have|has|got|ready|arrange|upload|email|mail|you (will|need to|should|have to)|your side|bhej\w*|denge|dunga|dungi|de denge|hai|hain|from (us|you|our)|stock)\b/i;
const FACTS: { decision: DecisionId; also?: RegExp }[] = [
  { decision: "done" },
  { decision: "approvals" },
  { decision: "budget" },
  { decision: "hosting" },
  { decision: "payments" },
  { decision: "brand" },
  { decision: "content", also: GIVES },
  { decision: "deadline" },
  { decision: "pages" },
  { decision: "style" },
];

export function extractWithRules(original: string): Candidate[] {
  const text = plainQuotes(original);
  const out: Candidate[] = [];
  const add = (decision: DecisionId, span: Span) => {
    const quote = text.slice(span.start, span.end).trim();
    if (quote) out.push({ decision, value: quote, quote });
  };

  // The project itself: prefer a noun in a sentence that asks for something.
  let project: Span | null = null;
  for (const re of [PROJECT_HI, PROJECT_EN, PROJECT_OTHER]) {
    const all = [...text.matchAll(new RegExp(re.source, re.flags + "g"))];
    const best =
      all.find((m) => ASKS.test(text.slice(Math.max(0, m.index - 60), m.index + m[0].length + 25)) && !NEGATION.test(text.slice(Math.max(0, m.index - 14), m.index))) ??
      all[0];
    if (best) {
      const raw = best[0].trimEnd();
      const lead = /^((?:hey|hi|hello|mujhe|hume|hamein|humein|humko|hamko|please)\s+)+/i.exec(raw)?.[0].length ?? 0;
      project = { start: best.index + lead, end: best.index + raw.length };
      add("project", project);
      break;
    }
  }

  // A written page list is one answer, not one answer per comma.
  const pageList = PAGE_LIST.exec(text) ?? PAGE_NAMES.exec(text);
  const listSpan = pageList && { start: pageList.index, end: pageList.index + pageList[0].trimEnd().length };
  if (listSpan) add("pages", listSpan);

  let lastFeature: { end: number } | null = null;
  let last: { decision: DecisionId; span: Span } | null = null;
  for (const c of clauses(text)) {
    if (listSpan && c.start >= listSpan.start && c.end <= listSpan.end) continue;
    // "text and photos", "blue and white": the second half belongs to the same answer.
    if (last && /^\s*(and|,|&|aur|,\s*and)\s*$/i.test(text.slice(last.span.end, c.start)) && c.text.split(/\s+/).length <= 3 && DECISIONS[last.decision].cue.test(c.text)) {
      last.span.end = c.end;
      const q = text.slice(last.span.start, last.span.end);
      out[out.length - 1] = { decision: last.decision, value: q, quote: q };
      continue;
    }
    last = null;
    // Read around the project phrase, so "website for our cafe with a menu" still gives "menu".
    const parts: Span[] = [];
    if (project && project.start < c.end && project.end > c.start) {
      if (project.start > c.start) parts.push({ start: c.start, end: project.start });
      if (project.end < c.end) parts.push({ start: project.end, end: c.end });
    } else {
      parts.push(c);
    }

    for (const part of parts) {
      while (part.start < part.end && /\s/.test(text[part.start])) part.start++;
      while (part.end > part.start && /\s/.test(text[part.end - 1])) part.end--;
      const words = text.slice(part.start, part.end);
      if (words.length < 2 || words.replace(HEDGE, "").trim() === "") continue;

      let fact = false;
      for (const f of FACTS) {
        const cue = DECISIONS[f.decision].cue.exec(words);
        if (!cue) continue;
        if (f.decision === "deadline" && OTHER_DATE.test(words)) continue;
        if (f.also && !f.also.test(words)) continue;
        // "bank transfer" and "invoice page" style overlaps: one clause gives one fact, except a date can sit beside another.
        if (fact && f.decision !== "deadline") continue;
        if (f.decision === "payments" && /\b(price|pricing) /i.test(words) && !/\bpay/i.test(words)) continue;
        // A date beside other words: keep the short date phrase when the clause is long.
        const short = f.decision === "pages" || (f.decision === "deadline" && words.split(/\s+/).length > 7);
        const span =
          short
            ? { start: part.start + cue.index, end: part.start + cue.index + cue[0].length }
            : trimFact(text, part);
        add(f.decision, span);
        if (["content", "style", "payments"].includes(f.decision)) last = { decision: f.decision, span };
        fact = true;
      }
      if (fact) continue;

      if (NOT_A_REQUEST.test(words)) continue;
      const noun = FEATURE_NOUN.test(words);
      const verb = FEATURE_VERB.test(words) && (REQUEST_WORD.test(words) || (PEOPLE_DO.test(words) && !HAPPENS_NOW.test(c.text)));
      // "see the timetable and book a class": the second half follows on from the first.
      const between = lastFeature ? text.slice(lastFeature.end, part.start) : "";
      const follows = !!lastFeature && /^\s*(,|and|or|&|aur|ya|,\s*(and|or|aur))\s*$/i.test(between) && words.split(/\s+/).length <= 8 && !NEW_SUBJECT.test(words);
      if (noun || verb || follows) {
        add("features", trimSpan(text, part));
        lastFeature = { end: part.end };
      }
    }
  }
  return out;
}
