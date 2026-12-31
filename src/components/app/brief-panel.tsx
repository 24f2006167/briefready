"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import type { BriefRow } from "@/lib/engine/brief";
import { DECISIONS } from "@/lib/engine/decisions";
import type { WorkLine } from "@/lib/engine/unlock";
import { actions } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Tag } from "./tag";

const small = "h-8 px-2 text-sm font-semibold text-primary underline-offset-4 hover:underline";
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function Row({ row, selected, onSelect }: { row: BriefRow; selected: boolean; onSelect: (id: string | null) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const gap = row.label === "missing";
  const fixed = row.label === "not-needed";
  const name = `${row.name}: ${row.quote ?? row.text}`;

  useEffect(() => {
    if (draft === null && wasEditing.current) editButton.current?.focus();
    wasEditing.current = draft !== null;
  }, [draft]);

  function save() {
    const value = (draft ?? "").trim();
    if (value && value !== row.text) {
      if (gap) actions.add(row.decision, value);
      else actions.edit(row.id, value);
    }
    setDraft(null);
  }

  return (
    <li id={`row-${row.id}`} className={cn("border-b border-border px-3 py-3", selected && "bg-secondary")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{row.name}</p>
          {draft === null ? (
            <p className={cn("break-words", row.label === "confirmed" ? "font-client text-lg leading-snug" : "leading-snug font-semibold")}>{upper(row.text)}</p>
          ) : (
            <form
              className="mt-1 grid gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <Textarea
                autoFocus
                aria-label={`${row.name}, your wording`}
                value={draft}
                maxLength={400}
                rows={2}
                className="min-h-14 bg-white text-base md:text-base"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setDraft(null);
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    save();
                  }
                }}
              />
              <div className="flex gap-2">
                <Button type="submit">Save</Button>
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
          {row.label === "unclear" && (
            <p className="mt-0.5 text-[15px]">
              They wrote <span className="font-client">“{row.quote}”</span>. {row.reason}
            </p>
          )}
          {row.label === "edited" && row.quote && (
            <p className="mt-0.5 text-[15px] text-muted-foreground">
              Client wrote <span className="font-client">“{row.quote}”</span>
            </p>
          )}
          {row.source === "reply" && row.label === "confirmed" && <p className="mt-0.5 text-[15px] text-muted-foreground">From the client’s reply</p>}
        </div>
        <Tag label={row.label} />
      </div>
      {draft === null && (
        <div className="mt-1 -ml-2 flex flex-wrap">
          {fixed ? (
            <button type="button" className={small} onClick={() => actions.notNeeded(row.decision, false)} aria-label={`Bring back ${row.name}`}>
              Bring back
            </button>
          ) : (
            <>
              <button ref={editButton} type="button" className={small} onClick={() => setDraft(gap || row.label === "unclear" ? "" : row.text)} aria-label={gap ? `Fill in ${row.name}` : `${row.label === "unclear" ? "Fill in" : "Edit"} ${name}`}>
                {gap || row.label === "unclear" ? "Fill in" : "Edit"}
              </button>
              {row.source === "request" && (
                <button type="button" className={small} aria-pressed={selected} onClick={() => onSelect(selected ? null : row.id)} aria-label={`Show in message: ${name}`}>
                  Show in message
                </button>
              )}
              {row.label === "edited" && (
                <button type="button" className={small} onClick={() => actions.restore(row.id)} aria-label={`Undo my edit to ${name}`}>
                  Undo my edit
                </button>
              )}
              {gap ? (
                <button type="button" className={small} onClick={() => actions.notNeeded(row.decision, true)} aria-label={`Mark ${row.name} as not needed`}>
                  Not needed
                </button>
              ) : (
                <button type="button" className={small} onClick={() => actions.remove(row.id)} aria-label={`Remove ${name}`}>
                  Remove
                </button>
              )}
            </>
          )}
        </div>
      )}
    </li>
  );
}

export function BriefPanel({ rows, selected, onSelect }: { rows: BriefRow[]; selected: string | null; onSelect: (id: string | null) => void }) {
  return (
    <ul className="border-t border-border">
      {rows.map((r) => (
        <Row key={r.id} row={r} selected={selected === r.id} onSelect={onSelect} />
      ))}
    </ul>
  );
}

export function Checklist({ lines, ticked }: { lines: WorkLine[]; ticked: string[] }) {
  const [value, setValue] = useState("");
  return (
    <>
      {lines.length === 0 ? (
        <p className="text-muted-foreground">No deliverables yet. They appear when the client confirms something, or you can add one below.</p>
      ) : (
        <ul className="grid gap-2.5">
          {lines.map((l) => (
            <li key={l.id} className="flex items-start gap-3">
              <Checkbox id={`tick-${l.id}`} className="mt-0.5 size-5" checked={ticked.includes(l.id)} onCheckedChange={(on) => actions.tick(l.id, on === true)} />
              <label htmlFor={`tick-${l.id}`} className="min-w-0 flex-1 leading-snug break-words">
                <span className={cn(ticked.includes(l.id) && "line-through")}>{upper(l.text)}</span>
                <span className="block text-[15px] text-muted-foreground">
                  {l.waitingFor.length ? `Waiting for: ${l.waitingFor.map((d) => DECISIONS[d].name.toLowerCase()).join(", ")}` : "Ready to start"}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = value.trim();
          if (!v) return;
          actions.add("features", v);
          setValue("");
        }}
      >
        <input
          aria-label="Add a deliverable"
          placeholder="Add a deliverable"
          value={value}
          maxLength={200}
          onChange={(e) => setValue(e.target.value)}
          className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-white px-3 outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button type="submit" variant="outline" className="h-10">
          Add
        </Button>
      </form>
    </>
  );
}
