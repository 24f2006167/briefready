import type { DecisionId } from "./types";

export interface Decision {
  id: DecisionId;
  /** Name shown in the brief. */
  name: string;
  /** Question sent to the client when nothing was said. */
  question: string;
  /** Tie-break when two questions unlock the same number of lines. Lower is asked first. */
  priceRank: number;
  /** Asked together in one closing question. */
  closing?: boolean;
  /** Words that show a quote is really about this decision. */
  cue: RegExp;
}

const DATE =
  /\b(\d{1,2}(st|nd|rd|th)?\s*(of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*|(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,4}|\d{1,2}[/-]\d{1,2}([/-]\d{2,4})?|\d{1,2}\s*(tareekh|tarikh)|(by|before|on|until|till|this|next|end of|start of|within|in)\s+(the\s+)?(end of\s+)?(this\s+|next\s+)?(mon|tues|wednes|thurs|fri|satur|sun)day|(by|before|until|till|on|for)\s+(the\s+)?(diwali|holi|eid|christmas|new year|navratri|durga puja|pongal|onam|rakhi|raksha bandhan|valentine'?s?( day)?|summer|launch|wedding|event)|(diwali|holi|eid|christmas|new year|navratri|pongal|onam|rakhi)\s+(se\s+)?(pehle|tak)|(by|before|in|within|end of|start of|next)\s+(the\s+)?(end of\s+)?(this\s+|next\s+)?(week|month|quarter|january|february|march|april|may|june|july|august|september|october|november|december)|(in|within|about|around|next)?\s*(\d+|one|two|three|four|five|six|ek|do|teen|char)\s*(-\s*\d+\s*)?(days?|weeks?|months?|din|hafte|hafton|mahine)|tomorrow|tonight|kal tak|today)\b/i;

const MONEY =
  /(₹|\$|€|£)\s?\d|\b(rs\.?|inr|usd|eur|gbp)\s?\d|\b\d[\d,.]*\s?(k|lakhs?|lacs?|crores?|rupees|rs|inr|usd|dollars|euros|hazaar|hazar)\b|\bbudget\s*(is|of|:|around|about|under|max(imum)?|up to|hai)?\s*(around|about|under|up to)?\s*\d/i;

/** The 12 decisions from our Round 1 plan. Order here is the order of the brief. */
export const DECISIONS: Record<DecisionId, Decision> = {
  project: {
    id: "project",
    name: "Project",
    question: "What exactly would you like us to make: a website, an app or something else?",
    priceRank: 1,
    cue: /\b(web\s?site|site|web\s?app|app|application|store|shop|landing page|portal|portfolio|platform|dashboard|system|software|tool|logo|brochure|poster|banner|flyer|video|page|blog|bot|chatbot|crm|design)\b/i,
  },
  pages: {
    id: "pages",
    name: "Pages",
    question: "Which pages or screens do you need?",
    priceRank: 3,
    cue: /\b((\d+|one|two|three|four|five|six|seven|eight|nine|ten|single|ek|do|teen|char|paanch)[\s-]*(web\s*)?(pages?|screens?|pager)|(home|about|contact|services?|landing|product|faq|gallery|menu)(\s*page|\s*screen)|sitemap)\b|\bpages?\s*[:\-(]|\b(home|about( us)?|contact( us)?|services|gallery|menu|faq|blog|team|staff|products)\s*,\s*[\w ]+(,| and | aur )/i,
  },
  features: {
    id: "features",
    name: "Feature",
    question: "What should people be able to do on it?",
    priceRank: 2,
    cue: /./,
  },
  style: {
    id: "style",
    name: "Style",
    question: "Can you share two or three websites whose look you like?",
    priceRank: 9,
    cue: /\b(red|blue|green|yellow|orange|purple|pink|black|white|grey|gray|brown|gold|beige|navy|maroon|teal|pastel|colou?rs?|dark (mode|theme)|light (mode|theme)|font|theme|rang|look(s)? like|similar to|style|inspired by)\b|#[0-9a-f]{3,6}\b|\b[\w-]+\.(com|in|org|net|co|io|app)\b/i,
  },
  content: {
    id: "content",
    name: "Text and images",
    question: "Who will supply the photos, prices and text, and when?",
    priceRank: 5,
    cue: /\b(photos?|pictures?|pics|images?|text|content|copy|videos?|write[- ]?ups?|descriptions?|product (list|details|data)|posts|articles|tasveer(en)?|foto)\b/i,
  },
  brand: {
    id: "brand",
    name: "Brand assets",
    question: "Do you already have a logo and brand colours?",
    priceRank: 10,
    cue: /\b(logos?|brand(ing)?|brand (colou?rs?|guide(lines)?|kit|book)|style guide)\b/i,
  },
  payments: {
    id: "payments",
    name: "Payments",
    question: "Should customers pay online, or on pickup or delivery?",
    priceRank: 0,
    cue: /\b(pay|pays|paying|payments?|paid|upi|gpay|google pay|phonepe|paytm|razorpay|stripe|paypal|cards?|cod|cash|netbanking|checkout|bank transfer|pickup|on delivery|invoice)\b/i,
  },
  hosting: {
    id: "hosting",
    name: "Hosting and domain",
    question: "Do you already have a domain name and hosting?",
    priceRank: 7,
    cue: /\b(domain|hosting|hosted?|server|godaddy|hostinger|namecheap|bigrock|cloudflare|aws|vercel|netlify|cpanel|app store|play store|url)\b/i,
  },
  deadline: {
    id: "deadline",
    name: "Deadline",
    question: "What is the latest date you need it by?",
    priceRank: 6,
    cue: DATE,
  },
  budget: {
    id: "budget",
    name: "Budget",
    question: "what budget you have in mind",
    priceRank: 20,
    closing: true,
    cue: MONEY,
  },
  approvals: {
    id: "approvals",
    name: "Approvals and revisions",
    question: "who will approve the work",
    priceRank: 21,
    closing: true,
    cue: /\b(approv\w*|sign[- ]?off|signs? off|revisions?|rounds? of (changes|edits|feedback|revisions?)|final say|final decision|final call|reviews? (it|the work|everything|each)|check with (my|our))\b/i,
  },
  done: {
    id: "done",
    name: "Definition of done",
    question: "what must be working for you to call it finished",
    priceRank: 22,
    closing: true,
    cue: /\b(finished when|done when|complete when|consider(ed)? (it )?(done|finished|complete)|call it (done|finished|complete)|ready when|acceptance|success (is|means|looks)|must be working|it is done|it's done)\b/i,
  },
};

export const DECISION_LIST = Object.values(DECISIONS);

export const HAS_DATE = DATE;
export const HAS_MONEY = MONEY;
