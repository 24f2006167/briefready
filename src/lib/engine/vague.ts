import type { DecisionId } from "./types";

export interface VagueRule {
  re: RegExp;
  decision: DecisionId;
  reason: string;
}

const STYLE_REASON = "People picture this differently, so ask for an example.";
const TIME_REASON = "This could mean days or weeks, so ask for a date.";
const MONEY_REASON = "This gives no amount, so ask for a range.";

/** Words that sound clear but do not settle anything. English and Hinglish. */
export const VAGUE_RULES: VagueRule[] = [
  {
    re: /\b(modern|clean|simple|sleek|professional|premium|elegant|stylish|beautiful|attractive|minimal(ist)?|classy|trendy|fancy|cool|eye[- ]?catching|catchy|aesthetic|nice[- ]looking|good[- ]looking|nice|user[- ]friendly|easy to use|unique|wow|standard|basic|decent|acch?[aie]|acch?a sa|sundar|badhiya|mast|saaf[- ]suthr[aie])\b/gi,
    decision: "style",
    reason: STYLE_REASON,
  },
  {
    re: /\b(asap|a\.s\.a\.p|as soon as possible|as early as possible|quick(ly)?|urgent(ly)?|soon|immediately|right away|in no time|no rush|no hurry|whenever|jaldi( se jaldi)?|turant|fatafat|jitna jaldi ho sake)\b/gi,
    decision: "deadline",
    reason: TIME_REASON,
  },
  {
    re: /\b(cheap(ly)?|affordable|low[- ]budget|small budget|tight budget|limited budget|budget is (tight|small|low|limited|flexible)|reasonable (price|rate|cost|budget)|not too expensive|best price|sast[aie]|kam budget|budget kam|budget (is )?(unlimited|not (a|an) (issue|problem)|no (issue|problem|bar)|negotiable)|no budget limit|unlimited budget|paise ki tension mat lo)\b/gi,
    decision: "budget",
    reason: MONEY_REASON,
  },
  {
    re: /\b(a few pages|some pages|a couple of pages|several pages|many pages|multiple pages|kuch pages)\b/gi,
    decision: "pages",
    reason: "This gives no page list, so ask which pages.",
  },
  {
    re: /\b(etc|and so on|and stuff|stuff like that|things like that|the usual (stuff|things|features)|all the basics|basic features|standard features|normal features|advanced features|everything (we|you) need|wagaira|vagera|like (amazon|flipkart|myntra|zomato|swiggy|uber|ola|facebook|instagram|whatsapp|youtube|netflix|airbnb|linkedin))\b/gi,
    decision: "features",
    reason: "This does not say which features are included.",
  },
];

/** Hedged wording: the client is still deciding. */
export const HEDGE =
  /\b(maybe|may be|perhaps|possibly|probably|if possible|if you can|if it'?s? (is )?(easy|cheap)|not sure|unsure|might|i think|we think|i guess|kind of|sort of|thinking (of|about)|considering|would be nice|nice to have|later on|at some point|shayad|ho sake to|ho sake toh|pata nahi|sochenge|dekhte hain|baad mein)\b/i;

/** A date in one of these clauses is about something other than when the project is due. */
export const OTHER_DATE =
  /\b((will|to|can|shall|'ll) (send|share|give|provide|supply|email|e-mail|mail|upload|write|hand over|courier|call|meet|pay|discuss)|call me|text me|send me|share (your|the) (quote|price|proposal)|get back|reply|let me know|quote by|meeting|travell?ing|out of (town|station)|since|founded|established|started in|bhej\w*|denge|de denge)\b/i;

/** The client ruled something out. */
export const NEGATION =
  /\b(do not|don'?t|does not|doesn'?t|no need (for|of|to)|not need(ed)?|not want|without|no|never|nahi|nahin|mat|bina)\b/i;

export interface VagueHit {
  start: number;
  end: number;
  quote: string;
  decision: DecisionId;
  reason: string;
}

export function findVague(text: string): VagueHit[] {
  const hits: VagueHit[] = [];
  for (const rule of VAGUE_RULES) {
    for (const m of text.matchAll(rule.re)) {
      const start = m.index;
      const end = start + m[0].length;
      const after = text.slice(end, end + 24);
      const before = text.slice(Math.max(0, start - 16), start);
      // "no rush" is found whole; "quick contact form" and "quick links" are features, not deadlines.
      if (/^quick$/i.test(m[0]) && /^\s+(contact|links?|view|search|reply|order|enquiry|inquiry|add)/i.test(after)) continue;
      // "standard features" and "basic features" belong to the features rule.
      if (rule.decision === "style" && /^(standard|basic)$/i.test(m[0]) && /^\s+features/i.test(after)) continue;
      // "not modern" or "don't want fancy" still needs a question, so negation does not matter here.
      // "customers can order quickly" and "loads quickly" describe the product, not the deadline.
      if (rule.decision === "deadline" && /\b(customers?|users?|visitors?|people|loads?|opens?|works?|runs?)\b[^.!?\n]*$/i.test(text.slice(Math.max(0, start - 60), start))) continue;
      if (/[-@.]$/.test(before) && !/\s[-]$/.test(before)) continue;
      hits.push({ start, end, quote: m[0], decision: rule.decision, reason: rule.reason });
    }
  }
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  return hits.filter((h, i) => !hits.some((o, j) => j < i && o.start <= h.start && o.end >= h.end));
}
