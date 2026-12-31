import { expect, test } from "vitest";
import { analyse } from "@/lib/engine/analyse";
import type { DecisionId } from "@/lib/engine/types";
import fresh from "../data/requests-fresh.json";
import requests from "../data/requests.json";

/**
 * Invented client messages, labelled by hand from the message alone.
 * A "guess" is a confirmed point for a decision the label does not list as confirmed.
 */
function score(set: { id: number; text: string; confirmed: object; unclear: string[] }[]) {
  const guesses: string[] = [];
  const missed: string[] = [];
  const unclearMissed: string[] = [];
  let expected = 0;
  let expectedUnclear = 0;
  for (const r of set) {
    const { points } = analyse(r.text, null);
    const sure = points.filter((p) => p.label === "confirmed");
    const labels = r.confirmed as Partial<Record<DecisionId, string[]>>;
    for (const p of sure) {
      if (!r.text.includes(p.quote)) guesses.push(`#${r.id} words not in message: ${p.quote}`);
      if (!labels[p.decision]) guesses.push(`#${r.id} ${p.decision}: ${p.quote}`);
    }
    for (const [d, phrases] of Object.entries(labels)) {
      for (const phrase of phrases) {
        expected++;
        const hit = sure.some((p) => p.decision === d && (p.quote.toLowerCase().includes(phrase.toLowerCase()) || phrase.toLowerCase().includes(p.quote.toLowerCase())));
        if (!hit) missed.push(`#${r.id} ${d}: ${phrase}`);
      }
    }
    for (const d of r.unclear) {
      expectedUnclear++;
      if (!points.some((p) => p.decision === d && p.label === "unclear")) unclearMissed.push(`#${r.id} ${d}`);
    }
  }
  return { guesses, missed, unclearMissed, expected, expectedUnclear };
}

test.each([
  ["20 labelled requests", requests],
  ["10 fresh requests", fresh],
])("%s: no guess is labelled Confirmed", (name, set) => {
  const s = score(set);
  process.stdout.write(
    `\n${name}, built-in reader: ${s.guesses.length} guesses, ${s.expected - s.missed.length}/${s.expected} confirmed points found, ${s.expectedUnclear - s.unclearMissed.length}/${s.expectedUnclear} unclear points found\n` +
      [...s.guesses.map((x) => `  guess ${x}`), ...s.missed.map((x) => `  missed ${x}`), ...s.unclearMissed.map((x) => `  not flagged ${x}`)].join("\n") +
      "\n",
  );
  expect(s.guesses).toEqual([]);
});
