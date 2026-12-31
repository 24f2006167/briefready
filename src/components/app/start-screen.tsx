"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Logo } from "@/components/site/logo";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { checkLength, MAX_CHARS } from "@/lib/limits";
import { SAMPLES } from "@/lib/samples";
import { actions, fetchSuggestions } from "@/lib/store";

export function StartScreen({ ready }: { ready: boolean }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);

  async function review(message = text) {
    if (busy) return;
    const problem = checkLength(message);
    if (problem) {
      setError(problem);
      box.current?.focus();
      return;
    }
    setError(null);
    setBusy(true);
    const result = await fetchSuggestions(message);
    setBusy(false);
    if ("error" in result) {
      setError(result.error);
      box.current?.focus();
      return;
    }
    actions.start(message, result.ai);
    window.scrollTo({ top: 0 });
  }

  // Links such as /app?sample=0 open that example straight away.
  const openSample = useEffectEvent(() => {
    const n = new URLSearchParams(window.location.search).get("sample");
    if (n === null) return;
    window.history.replaceState(null, "", "/app");
    const sample = SAMPLES[Number(n)];
    if (!sample) return;
    setText(sample.text);
    void review(sample.text);
  });
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => openSample(), 0);
    return () => clearTimeout(timer);
  }, [ready]);

  const count = text.trim().length;
  return (
    <div className="min-h-dvh bg-ink pb-16 text-white">
        <header className="mx-auto max-w-3xl px-5 pt-5">
          <Link href="/" aria-label="BriefReady home" className="inline-block">
            <Logo dark />
          </Link>
        </header>
        <main className="mx-auto max-w-3xl px-5 pt-10 sm:pt-14">
          <h1 className="font-heading text-5xl leading-[0.95] font-extrabold sm:text-6xl">What did your client write?</h1>
          <p className="mt-3 text-lg text-[#ddd1f0]">Paste it below. You get back a brief and the questions to send.</p>
          <form
            className="mt-7 rounded-2xl rounded-bl-sm bg-white p-5 text-ink sm:p-7"
            onSubmit={(e) => {
              e.preventDefault();
              void review();
            }}
            noValidate
          >
            <label htmlFor="request" className="text-lg font-bold">
              Your client’s message
            </label>
            <Textarea
              ref={box}
              id="request"
              value={text}
              readOnly={busy}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void review();
                }
              }}
              aria-invalid={!!error}
              aria-describedby={error ? "request-error request-note" : "request-note"}
              placeholder="Paste the chat or email here, exactly as they wrote it."
              className="mt-2 max-h-[45vh] min-h-44 bg-white font-client text-lg leading-relaxed md:text-lg"
            />
            <div className="mt-1.5 flex min-h-6 justify-between gap-4 text-sm">
              <p id="request-error" role="alert" className="font-semibold text-alarm">
                {error}
              </p>
              {count > MAX_CHARS * 0.8 && (
                <p className={count > MAX_CHARS ? "font-semibold text-alarm" : "text-muted-foreground"}>
                  {count.toLocaleString("en-IN")} of {MAX_CHARS.toLocaleString("en-IN")}
                </p>
              )}
            </div>
            <Button type="submit" size="lg" className="mt-1 h-12 w-full text-lg font-bold" disabled={!ready} aria-disabled={busy}>
              {busy ? "Reading the message…" : "Find what to ask"}
            </Button>
            <p role="status" className="sr-only">
              {busy ? "Reading the message" : ""}
            </p>
            <p id="request-note" className="mt-3 text-sm text-muted-foreground">
              The text may be sent to Google’s Gemini API to be read. Remove names, phone numbers and other private details first. We do not store it. Your draft stays in this browser.
            </p>
          </form>
          <section aria-labelledby="samples" className="mt-10">
            <h2 id="samples" className="text-lg font-bold">
              Or try a sample
            </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {SAMPLES.map((s) => (
              <li key={s.name}>
                <button
                  type="button"
                  disabled={!ready || busy}
                  onClick={() => {
                    setText(s.text);
                    void review(s.text);
                  }}
                  className="w-full rounded-lg bg-white/10 px-4 py-3 text-left outline-none hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-sun"
                >
                  <span className="font-bold">{s.name}</span>
                  <span className="mt-0.5 line-clamp-1 font-client text-[#ddd1f0]">{s.text}</span>
                </button>
              </li>
            ))}
          </ul>
          </section>
        </main>
    </div>
  );
}
