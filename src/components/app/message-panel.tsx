"use client";

import { useEffect, useRef } from "react";
import type { BriefRow } from "@/lib/engine/brief";
import { cn } from "@/lib/utils";

interface Piece {
  start: number;
  end: number;
  rows: BriefRow[];
}

/** The client's own message, never changed, with every used phrase highlighted. */
export function MessagePanel({ text, rows, selected, onSelect }: { text: string; rows: BriefRow[]; selected: string | null; onSelect: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const spans = rows.filter((r) => r.source === "request" && r.start !== undefined);

  useEffect(() => {
    if (selected) box.current?.querySelector("[data-on=true]")?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const cuts = [...new Set([0, text.length, ...spans.flatMap((r) => [r.start!, r.end!])])].sort((a, b) => a - b);
  const pieces: Piece[] = cuts.slice(0, -1).map((start, i) => ({
    start,
    end: cuts[i + 1],
    rows: spans.filter((r) => r.start! <= start && r.end! >= cuts[i + 1]).sort((a, b) => a.end! - a.start! - (b.end! - b.start!)),
  }));

  return (
    <div ref={box} className="font-client text-lg leading-[1.75] break-words whitespace-pre-wrap">
      {pieces.map((p) => {
        const words = text.slice(p.start, p.end);
        const row = p.rows[0];
        if (!row) return <span key={p.start}>{words}</span>;
        const on = p.rows.some((r) => r.id === selected);
        return (
          <mark
            key={p.start}
            data-on={on}
            onClick={() => onSelect(row.id)}
            className={cn("cursor-pointer rounded-[3px] box-decoration-clone px-[0.12em] py-[0.04em] text-ink", row.label === "unclear" ? "bg-sun" : "bg-mint", on && "outline-3 outline-primary")}
          >
            {words}
          </mark>
        );
      })}
    </div>
  );
}
