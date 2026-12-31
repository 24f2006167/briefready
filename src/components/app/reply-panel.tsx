"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { DECISIONS } from "@/lib/engine/decisions";
import { reviewReply, type ReplyReview } from "@/lib/engine/reply";
import type { Question } from "@/lib/engine/unlock";
import { checkLength } from "@/lib/limits";
import { actions, fetchSuggestions, type Draft } from "@/lib/store";

const KIND = { answers: "Answers", adds: "Adds", changes: "Changes" } as const;

export function ReplyPanel({ draft, questions }: { draft: Draft; questions: Question[] }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<ReplyReview | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const result = useRef<HTMLHeadingElement>(null);

  async function read() {
    if (busy) return;
    const problem = checkLength(text, "reply");
    if (problem) {
      setError(problem);
      box.current?.focus();
      return;
    }
    setError(null);
    setDone(null);
    setBusy(true);
    const got = await fetchSuggestions(text);
    setBusy(false);
    if ("error" in got) {
      setError(got.error);
      return;
    }
    const next = reviewReply(text, draft.asked ?? questions, draft.brief, got.ai);
    setReview(next);
    // A change to something already confirmed needs a deliberate tick.
    setChosen(next.changes.filter((c) => c.kind !== "changes").map((c) => c.id));
    requestAnimationFrame(() => result.current?.focus());
  }

  function apply() {
    if (!review) return;
    const accepted = review.changes.filter((c) => chosen.includes(c.id));
    if (accepted.length) actions.reply(accepted);
    setDone(accepted.length ? `${accepted.length} ${accepted.length === 1 ? "point" : "points"} added to the brief.` : "Nothing was changed.");
    setReview(null);
    setText("");
    box.current?.focus();
  }

  return (
    <div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void read();
        }}
      >
        <label htmlFor="reply" className="text-xl font-bold">
          Got a reply?
        </label>
        <p id="reply-note" className="mt-1 text-[15px] text-muted-foreground">
          Paste it here to update the brief. Numbered answers like “1. We will send photos” are matched to {draft.asked ? "the questions you last copied" : "the questions above"}.
        </p>
        <Textarea
          ref={box}
          id="reply"
          value={text}
          readOnly={busy}
          aria-invalid={!!error}
          aria-describedby={error ? "reply-error reply-note" : "reply-note"}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
            setReview(null);
          }}
          className="mt-2 max-h-72 min-h-28 bg-white font-client text-lg md:text-lg"
        />
        <p id="reply-error" role="alert" className="mt-1 text-sm font-semibold text-alarm">
          {error}
        </p>
        <Button type="submit" variant="outline" size="lg" className="mt-2 h-11 px-5 text-base font-bold" aria-disabled={busy}>
          {busy ? "Reading the reply…" : "Read the reply"}
        </Button>
      </form>
      <p role="status" className="mt-3 font-semibold empty:hidden">
        {done}
      </p>

      {review && (
        <div className="mt-5 rounded-xl border-2 border-primary p-4">
          <h3 ref={result} tabIndex={-1} className="text-lg font-bold outline-none">
            {review.changes.length ? "Check these before they go in" : "No clear answers in this reply"}
          </h3>
          {review.changes.length > 0 && (
            <ul className="mt-3 grid gap-3">
              {review.changes.map((c) => (
                <li key={c.id} className="flex items-start gap-3">
                  <Checkbox id={`change-${c.id}`} className="mt-0.5 size-5" checked={chosen.includes(c.id)} onCheckedChange={(on) => setChosen((x) => (on === true ? [...x, c.id] : x.filter((i) => i !== c.id)))} />
                  <label htmlFor={`change-${c.id}`} className="min-w-0 flex-1 leading-snug break-words">
                    <b>
                      {KIND[c.kind]} {DECISIONS[c.decision].name.toLowerCase()}:
                    </b>{" "}
                    <span className="font-client">“{c.point.quote}”</span>
                    {c.previous && (
                      <span className="block text-[15px] text-alarm">
                        This replaces <span className="font-client">“{c.previous}”</span>. Tick it only if you agree.
                      </span>
                    )}
                  </label>
                </li>
              ))}
            </ul>
          )}
          {review.stillOpen.length > 0 && (
            <div className="mt-4">
              <p className="font-bold">Still open</p>
              <ul className="mt-1 grid gap-1.5 text-[15px]">
                {review.stillOpen.map((s, i) => (
                  <li key={i}>
                    <span className="font-client">“{s.quote}”</span> {s.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {review.changes.length === 0 && review.stillOpen.length === 0 && <p className="mt-2">Try pasting the client’s full answer, or fill in the brief yourself.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {review.changes.length > 0 && (
              <Button size="lg" onClick={apply} disabled={chosen.length === 0}>
                Update the brief
              </Button>
            )}
            <Button size="lg" variant="outline" onClick={() => setReview(null)}>
              Close
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
