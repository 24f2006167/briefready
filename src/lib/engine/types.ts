export const DECISION_IDS = [
  "project",
  "pages",
  "features",
  "style",
  "content",
  "brand",
  "payments",
  "hosting",
  "deadline",
  "budget",
  "approvals",
  "done",
] as const;

export type DecisionId = (typeof DECISION_IDS)[number];

export type Label = "confirmed" | "unclear" | "missing";

/** What the AI (or the built-in rules) suggest. Nothing here is trusted yet. */
export interface Candidate {
  decision: DecisionId;
  value: string;
  quote: string;
}

export type PointSource = "request" | "reply";

/** A point that survived the checks. It always carries the client's words. */
export interface Point {
  id: string;
  decision: DecisionId;
  /** What the brief says. For checked points this never adds words to the quote. */
  value: string;
  quote: string;
  /** Position of the quote in its source text. */
  start: number;
  end: number;
  source: PointSource;
  label: "confirmed" | "unclear";
  /** Plain-language reason when the label is "unclear". */
  reason?: string;
  why?: "vague" | "hedged" | "conflict";
  /** True when the client ruled something out, such as "no blog". */
  excluded?: boolean;
}

export interface Rejection {
  value: string;
  quote: string;
  decision: DecisionId;
  check: "quote" | "value" | "topic";
  reason: string;
}

export interface Contradiction {
  id: string;
  decision: DecisionId;
  a: { quote: string; start: number };
  b: { quote: string; start: number };
  question: string;
  /** "rule" is certain by our rules, "ai" is only a suggestion to look at. */
  origin: "rule" | "ai";
}

export interface Analysis {
  points: Point[];
  contradictions: Contradiction[];
  rejections: Rejection[];
}
