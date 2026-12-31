import { useSyncExternalStore } from "react";
import { z } from "zod";
import { analyse, type Suggestions } from "./engine/analyse";
import { applyReply, type ReplyChange } from "./engine/reply";
import { DECISION_IDS, type DecisionId, type Rejection } from "./engine/types";
import type { BriefState, Question } from "./engine/unlock";

const KEY = "briefready.draft.v1";

const decision = z.enum(DECISION_IDS);
const point = z.object({
  id: z.string(),
  decision,
  value: z.string(),
  quote: z.string(),
  start: z.number(),
  end: z.number(),
  source: z.enum(["request", "reply"]),
  label: z.enum(["confirmed", "unclear"]),
  reason: z.string().optional(),
  why: z.enum(["vague", "hedged", "conflict"]).optional(),
  excluded: z.boolean().optional(),
});
const side = z.object({ quote: z.string(), start: z.number() });
const draftSchema = z.object({
  text: z.string().min(1),
  reader: z.enum(["ai", "rules"]),
  brief: z.object({
    points: z.array(point),
    contradictions: z.array(z.object({ id: z.string(), decision, a: side, b: side, question: z.string(), origin: z.enum(["rule", "ai"]) })),
    edits: z.record(z.string(), z.string()),
    added: z.array(z.object({ id: z.string(), decision, value: z.string() })),
    removed: z.array(z.string()),
    notNeeded: z.array(decision),
    settled: z.array(z.string()),
  }),
  rejections: z.array(
    z.object({ value: z.string(), quote: z.string(), decision, check: z.enum(["quote", "value", "topic"]), reason: z.string() }),
  ),
  /** Questions as they were last copied, so a numbered reply matches the right ones. */
  asked: z.array(z.object({ id: z.string(), text: z.string(), decisions: z.array(decision), unlocks: z.array(z.string()) })).nullable(),
  ticked: z.array(z.string()),
});

export type Draft = z.infer<typeof draftSchema>;

interface Snapshot {
  /** False on the server and during the first paint, before the saved draft is read. */
  loaded: boolean;
  draft: Draft | null;
  canUndo: boolean;
  /** True when the browser refused to save, for example in some private windows. */
  notSaved: boolean;
}

const SERVER: Snapshot = { loaded: false, draft: null, canUndo: false, notSaved: false };
let snapshot: Snapshot = SERVER;
let history: Draft[] = [];
const listeners = new Set<() => void>();

function read(): Draft | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = draftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function write(draft: Draft | null): boolean {
  try {
    if (draft) localStorage.setItem(KEY, JSON.stringify(draft));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

function emit(draft: Draft | null) {
  const saved = write(draft);
  snapshot = { loaded: true, draft, canUndo: history.length > 0, notSaved: !saved };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!snapshot.loaded) {
    snapshot = { loaded: true, draft: read(), canUndo: false, notSaved: false };
    queueMicrotask(() => listeners.forEach((l) => l()));
  }
  return () => {
    listeners.delete(listener);
  };
}

export const useDraft = () => useSyncExternalStore(subscribe, () => snapshot, () => SERVER);

function change(fn: (d: Draft) => Draft, undoable = true) {
  const d = snapshot.draft;
  if (!d) return;
  if (undoable) history = [...history.slice(-19), d];
  emit(fn(d));
}
const changeBrief = (fn: (b: BriefState) => BriefState) => change((d) => ({ ...d, brief: fn(d.brief) }));
const uid = () => `added-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const actions = {
  start(text: string, ai: Suggestions | null) {
    const { points, contradictions, rejections } = analyse(text, ai);
    history = [];
    emit({
      text,
      reader: ai ? "ai" : "rules",
      brief: { points, contradictions, edits: {}, added: [], removed: [], notNeeded: [], settled: [] },
      rejections: rejections as Rejection[],
      asked: null,
      ticked: [],
    });
  },
  clear() {
    history = [];
    emit(null);
  },
  undo() {
    const previous = history.at(-1);
    if (!previous) return;
    history = history.slice(0, -1);
    emit(previous);
  },
  edit(id: string, value: string) {
    changeBrief((b) =>
      b.added.some((a) => a.id === id)
        ? { ...b, added: b.added.map((a) => (a.id === id ? { ...a, value } : a)) }
        : { ...b, edits: { ...b.edits, [id]: value } },
    );
  },
  restore(id: string) {
    changeBrief((b) => ({ ...b, edits: Object.fromEntries(Object.entries(b.edits).filter(([k]) => k !== id)) }));
  },
  add(d: DecisionId, value: string) {
    changeBrief((b) => ({ ...b, added: [...b.added, { id: uid(), decision: d, value }], notNeeded: b.notNeeded.filter((x) => x !== d) }));
  },
  remove(id: string) {
    changeBrief((b) =>
      b.added.some((a) => a.id === id) ? { ...b, added: b.added.filter((a) => a.id !== id) } : { ...b, removed: [...new Set([...b.removed, id])] },
    );
  },
  notNeeded(d: DecisionId, yes: boolean) {
    changeBrief((b) => ({ ...b, notNeeded: yes ? [...new Set([...b.notNeeded, d])] : b.notNeeded.filter((x) => x !== d) }));
  },
  /** Settle a contradiction by keeping one side, or keep both when they do not really disagree. */
  settle(id: string, keep: "a" | "b" | "both") {
    changeBrief((b) => {
      const k = b.contradictions.find((x) => x.id === id);
      if (!k) return b;
      const drop = keep === "a" ? k.b : keep === "b" ? k.a : null;
      const gone = drop ? b.points.filter((p) => p.decision !== "project" && p.start < drop.start + drop.quote.length && p.end > drop.start).map((p) => p.id) : [];
      return { ...b, settled: [...b.settled, id], removed: [...new Set([...b.removed, ...gone])] };
    });
  },
  reply(accepted: ReplyChange[]) {
    changeBrief((b) => applyReply(b, accepted));
  },
  asked(questions: Question[]) {
    change((d) => ({ ...d, asked: questions }), false);
  },
  tick(id: string, on: boolean) {
    change((d) => ({ ...d, ticked: on ? [...new Set([...d.ticked, id])] : d.ticked.filter((x) => x !== id) }), false);
  },
};

export type FetchResult = { ai: Suggestions | null } | { error: string };

/** Ask the server for AI suggestions. Any failure means "use the built-in reader", never a dead end. */
export async function fetchSuggestions(text: string): Promise<FetchResult> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15_000);
  try {
    const res = await fetch("/api/suggest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
      signal: abort.signal,
    });
    const data = await res.json();
    if (res.status === 400 || res.status === 413) return { error: String(data.error ?? "That message could not be read.") };
    if (res.ok && data.source === "ai" && Array.isArray(data.points)) return { ai: { points: data.points, contradictions: data.contradictions } };
    return { ai: null };
  } catch {
    return { ai: null };
  } finally {
    clearTimeout(timer);
  }
}
