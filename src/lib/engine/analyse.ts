import { runChecks } from "./checks";
import { extractWithRules } from "./rules";
import type { Analysis, Candidate, PointSource } from "./types";

export interface Suggestions {
  points: Candidate[];
  contradictions?: { a: string; b: string }[];
}

/**
 * Suggestions come from the AI when it is available and from our own reader
 * when it is not. Both go through exactly the same checks.
 */
export function analyse(text: string, ai: Suggestions | null, source: PointSource = "request"): Analysis {
  const own = extractWithRules(text);
  const aiHasFeatures = !!ai?.points.some((p) => p.decision === "features");
  const aiHasProject = !!ai?.points.some((p) => p.decision === "project");
  const extra = own.filter((c) => (c.decision === "features" ? !aiHasFeatures : c.decision === "project" ? !aiHasProject : true));
  return runChecks(text, [...(ai?.points ?? []), ...extra], { source, aiContradictions: ai?.contradictions });
}
