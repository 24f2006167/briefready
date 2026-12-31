"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/site/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { briefAsText, briefRows, questionsAsText } from "@/lib/engine/brief";
import { buildPlan } from "@/lib/engine/unlock";
import { actions, type Draft } from "@/lib/store";
import { cn } from "@/lib/utils";
import { BriefPanel, Checklist } from "./brief-panel";
import { CopyButton } from "./copy-button";
import { MessagePanel } from "./message-panel";
import { ReplyPanel } from "./reply-panel";
import { Tag } from "./tag";

const TABS = [
  ["message", "Message"],
  ["brief", "Brief"],
  ["questions", "Questions"],
] as const;
type Tab = (typeof TABS)[number][0];

export function Workspace({ draft, canUndo, notSaved }: { draft: Draft; canUndo: boolean; notSaved: boolean }) {
  const { brief } = draft;
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("questions");
  const [confirming, setConfirming] = useState(false);
  // This screen only renders in the browser, so the address is always available.
  const [askedForSample] = useState(() => new URLSearchParams(window.location.search).has("sample"));
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const plan = buildPlan(brief);
  const rows = briefRows(brief);
  const count = (l: string) => rows.filter((r) => r.label === l).length;
  const conflicts = brief.contradictions.filter((k) => !brief.settled.includes(k.id));
  const noProject = !rows.some((r) => r.decision === "project" && r.label !== "missing");
  const nameOf = (id: string) => plan.lines.find((l) => l.id === id)?.text ?? "";

  const headline =
    plan.lines.length === 0
      ? "Nothing is ready to start yet"
      : plan.ready === plan.lines.length
        ? `All ${plan.lines.length} ${plan.lines.length === 1 ? "task is" : "tasks are"} ready to start`
        : `${plan.ready} of ${plan.lines.length} ${plan.lines.length === 1 ? "task" : "tasks"} ready to start`;

  const panel = (t: Tab) => cn("min-w-0 lg:block", tab !== t && "hidden");

  return (
    <div className="pb-16">
      <header className="bg-ink text-white">
        <div className="mx-auto max-w-[1400px] px-5 pt-5 pb-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/" aria-label="BriefReady home">
              <Logo dark />
            </Link>
            <div className="flex gap-2">
              {canUndo && (
                <Button variant="ghost" size="lg" className="text-white hover:bg-white/15 hover:text-white" onClick={actions.undo}>
                  Undo
                </Button>
              )}
              <Button variant="ghost" size="lg" className="bg-white/10 text-white hover:bg-white/20 hover:text-white" onClick={() => setConfirming(true)}>
                New message
              </Button>
            </div>
          </div>
          <h1 ref={heading} tabIndex={-1} className="mt-5 font-heading text-5xl leading-none font-extrabold text-sun outline-none sm:text-6xl">
            {headline}
          </h1>
          <p className="mt-2.5 max-w-3xl text-lg" aria-live="polite">
            {plan.next
              ? `Next: send your client the questions below. The first ${plan.next.after === 1 ? "answer" : `${plan.next.after} answers`} will make ${plan.next.ready === plan.lines.length ? "every task" : `${plan.next.ready} of ${plan.lines.length}`} ready.`
              : plan.questions.length
                ? "Next: send your client the questions below to settle the open points."
                : "Every decision is settled. Copy the brief and share it with your client to agree it."}
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-2">
            <Tag label="confirmed">{count("confirmed")} confirmed</Tag>
            <Tag label="unclear">{count("unclear")} unclear</Tag>
            <span className="rounded bg-white">
              <Tag label="missing">{count("missing")} missing</Tag>
            </span>
            <span className="text-[15px] text-[#ddd1f0]">
              {draft.reader === "ai" ? "Read by AI, then checked by our rules." : "Read by our built-in rules. The AI was not available, so check for anything missed."}
            </span>
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-5">
        {notSaved && (
          <p role="alert" className="mt-5 rounded-lg bg-sun px-4 py-3 font-semibold">
            This browser is not saving your draft. Copy your brief before you close the page.
          </p>
        )}
        {askedForSample && (
          <p className="mt-5 rounded-lg bg-secondary px-4 py-3">
            <b>Your earlier draft is still here, so we did not replace it.</b> Choose “New message” first if you want to open the example.
          </p>
        )}
        {noProject && (
          <p className="mt-5 rounded-lg bg-secondary px-4 py-3">
            <b>We could not find a project in this message.</b> Check that you pasted the right text, or fill in the Project line yourself.
          </p>
        )}
        {conflicts.length > 0 && (
          <section aria-labelledby="conflicts" className="mt-5 rounded-xl bg-sun p-5">
            <h2 id="conflicts" className="text-xl font-bold">
              The message disagrees with itself
            </h2>
            <ul className="mt-2 grid gap-4">
              {conflicts.map((k) => (
                <li key={k.id}>
                  <p>
                    <span className="font-client text-lg">“{k.a.quote}”</span> and <span className="font-client text-lg">“{k.b.quote}”</span>
                    {k.origin === "ai" && <span className="text-[15px]"> (spotted by AI, so check it yourself)</span>}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <Button variant="outline" size="lg" onClick={() => actions.settle(k.id, "a")}>Keep the first</Button>
                    <Button variant="outline" size="lg" onClick={() => actions.settle(k.id, "b")}>Keep the second</Button>
                    <Button variant="outline" size="lg" onClick={() => actions.settle(k.id, "both")}>Both are fine</Button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[15px]">Not sure? Leave it. It is in your list of questions.</p>
          </section>
        )}

        <div role="group" aria-label="Choose what to show" className="sticky top-0 z-10 -mx-5 mt-4 grid grid-cols-3 gap-1 border-b border-border bg-white px-5 py-2 lg:hidden">
          {TABS.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={cn("h-11 rounded-lg font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring", tab === id ? "bg-ink text-white" : "bg-secondary")}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-10 lg:grid-cols-[0.8fr_1.15fr_1.05fr]">
          <section aria-labelledby="h-message" className={panel("message")}>
            <div className="lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:pr-1">
              <h2 id="h-message" className="mb-2 text-xl font-bold">
                Client’s message
              </h2>
              <MessagePanel
                text={draft.text}
                rows={rows}
                selected={selected}
                onSelect={(id) => {
                  setSelected(id);
                  setTab("brief");
                  requestAnimationFrame(() => document.getElementById(`row-${id}`)?.scrollIntoView({ block: "center" }));
                }}
              />
            </div>
          </section>

          <section aria-labelledby="h-brief" className={panel("brief")}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="h-brief" className="text-xl font-bold">
                Your brief so far
              </h2>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={briefAsText(brief)} label="Copy brief" variant="outline" className="font-bold" />
                <CopyButton text={briefAsText(brief, true)} label="Copy as Markdown" variant="outline" className="font-bold" />
              </div>
            </div>
            <BriefPanel
              rows={rows}
              selected={selected}
              onSelect={(id) => {
                setSelected(id);
                if (id && window.matchMedia("(max-width: 1023px)").matches) setTab("message");
              }}
            />
            <h2 className="mt-8 mb-3 text-xl font-bold">Deliverables checklist</h2>
            <Checklist lines={plan.lines} ticked={draft.ticked} />
          </section>

          <section aria-labelledby="h-questions" className={panel("questions")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="h-questions" className="text-xl font-bold">
                Send these to your client
              </h2>
              {plan.questions.length > 0 && (
                <CopyButton text={questionsAsText(plan.questions)} label="Copy questions" onCopied={() => actions.asked(plan.questions)} className="font-bold" />
              )}
            </div>
            {plan.questions.length === 0 ? (
              <p className="mt-2">No open questions.</p>
            ) : (
              <>
                <p className="mt-1 text-[15px] text-muted-foreground">The answer that unlocks the most work comes first.</p>
                <ol className="mt-3 border-t border-border">
                  {plan.questions.map((q, i) => (
                    <li key={q.id} className={cn("grid grid-cols-[1.6rem_1fr] gap-x-1 border-b border-border px-3 py-3", q.unlocks.length > 0 && i < 2 && "bg-secondary")}>
                      <span className="font-bold">{i + 1}.</span>
                      <div className="min-w-0">
                        <p className="leading-snug font-semibold break-words">{q.text}</p>
                        {q.unlocks.length > 0 && (
                          <p className="mt-1 text-[15px] break-words">
                            <b className="text-primary">
                              Unlocks {q.unlocks.length} {q.unlocks.length === 1 ? "task" : "tasks"}:
                            </b>{" "}
                            <span className="font-client">{q.unlocks.map(nameOf).join("; ")}</span>
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
                {plan.held > 0 && (
                  <p className="mt-2 text-[15px] text-muted-foreground">
                    {plan.held} more {plan.held === 1 ? "question comes" : "questions come"} up after these are answered, to keep the message short.
                  </p>
                )}
              </>
            )}
            <div className="mt-9">
              <ReplyPanel draft={draft} questions={plan.questions} />
            </div>
          </section>
        </div>

        {draft.rejections.length > 0 && (
          <details className="mt-10 rounded-xl bg-secondary px-5 py-4">
            <summary className="cursor-pointer font-bold">
              What our checks stopped ({draft.rejections.length})
            </summary>
            <p className="mt-2">The AI suggested these, but the client’s message did not support them.</p>
            <ul className="mt-2 grid gap-2">
              {draft.rejections.map((r, i) => (
                <li key={i}>
                  <b>{r.value}</b> from <span className="font-client">“{r.quote}”</span>. {r.reason}
                </li>
              ))}
            </ul>
          </details>
        )}
      </main>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogTitle className="text-xl font-bold">Start a new message?</DialogTitle>
          <DialogDescription className="text-base">This clears the current draft from this browser. It cannot be undone, so copy your brief first if you need it.</DialogDescription>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={actions.clear}>Clear draft</Button>
            <Button size="lg" variant="outline" onClick={() => setConfirming(false)}>Keep working</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
