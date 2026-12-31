"use client";

import { useState } from "react";
import { analyse } from "@/lib/engine/analyse";
import type { DecisionId } from "@/lib/engine/types";
import { buildPlan } from "@/lib/engine/unlock";
import { SAMPLES } from "@/lib/samples";
import { cn } from "@/lib/utils";

/** The real engine on the bakery message. Tapping a question marks it as answered. */
const { points, contradictions } = analyse(SAMPLES[0].text, null);
const plan = (answered: DecisionId[]) => buildPlan({ points, contradictions, edits: {}, added: [], removed: [], settled: [], notNeeded: answered });
const QUESTIONS = plan([]).questions.filter((q) => q.unlocks.length > 0);
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function UnlockDemo() {
  const [answered, setAnswered] = useState<DecisionId[]>([]);
  const { lines, ready } = plan(answered);
  return (
    <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div>
        <h3 className="text-lg font-bold">Tap a question to answer it</h3>
        <ul className="mt-3 border-t-2 border-ink">
          {QUESTIONS.map((q) => {
            const d = q.decisions[0];
            const on = answered.includes(d);
            return (
              <li key={q.id} className="border-b border-ink/25">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setAnswered(on ? answered.filter((x) => x !== d) : [...answered, d])}
                  className="flex w-full items-center gap-4 py-3.5 text-left text-lg leading-snug outline-none hover:bg-ink/5 focus-visible:ring-3 focus-visible:ring-ink"
                >
                  <span aria-hidden className={cn("grid size-7 shrink-0 place-items-center rounded-md border-2 border-ink text-base font-bold", on && "bg-ink text-sun")}>
                    {on && "✓"}
                  </span>
                  <span className={cn("font-semibold", on && "line-through decoration-2")}>{q.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="rounded-2xl bg-white p-6 sm:p-8">
        <p aria-live="polite" className="font-heading text-6xl leading-none font-extrabold sm:text-7xl">
          {ready} of {lines.length}
          <span className="mt-1 block font-sans text-lg font-semibold tracking-normal">tasks ready to start</span>
        </p>
        <ul className="mt-6 grid gap-2">
          {lines.map((l) => {
            const ok = l.waitingFor.length === 0;
            return (
              <li key={l.id} className={cn("flex items-center justify-between gap-3 rounded-lg px-4 py-3 transition-colors duration-300", ok ? "bg-mint" : "bg-secondary")}>
                <span className="font-client text-lg leading-tight">{upper(l.text)}</span>
                <span className="shrink-0 text-sm font-bold">{ok ? "Ready" : `Waiting for ${l.waitingFor.length}`}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
