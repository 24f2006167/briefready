import Link from "next/link";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { Logo, Mark } from "./logo";
import { UnlockDemo } from "./unlock-demo";

const WRAP = "mx-auto max-w-[1240px] px-5 sm:px-8";
const H2 = "font-heading text-5xl leading-[0.95] font-extrabold text-balance sm:text-6xl lg:text-7xl";
const CTA = "inline-flex h-13 items-center justify-center rounded-lg px-7 text-lg font-bold outline-none focus-visible:ring-4";
const YELLOW = cn(CTA, "bg-sun text-ink hover:bg-[#ffe970] focus-visible:ring-white");

function Pen({ i, unclear, children }: { i: number; unclear?: boolean; children: string }) {
  return (
    <mark className="sweep rounded-[3px] box-decoration-clone px-[0.12em] text-ink" style={{ "--i": i, "--pen": unclear ? "var(--sun)" : "var(--mint)" } as CSSProperties}>
      {children}
    </mark>
  );
}

const TALK = [
  { sample: 2, text: "Bhai hamari coaching class ke liye ek simple si website chahiye, jaldi.", note: "It reads Hinglish, and knows “simple” and “jaldi” settle nothing." },
  { sample: 3, text: "No rush on this, but I need it by Friday.", note: "It notices when a message disagrees with itself, and shows you both parts." },
  { sample: 1, text: "Build a modern website quickly", note: "Five words are enough to start. It tells you everything that is missing." },
];

export function Landing() {
  return (
    <>
      <a href="#main" className="sr-only z-30 bg-white p-3 font-bold focus:not-sr-only focus:absolute">
        Skip to content
      </a>
      <header className="sticky top-0 z-20 bg-ink text-white">
        <div className={cn(WRAP, "flex h-18 items-center justify-between gap-6")}>
          <Link href="/" aria-label="BriefReady home">
            <Logo dark />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-8 font-semibold">
            <a className="hidden hover:text-sun md:block" href="#unlock">How it works</a>
            <a className="hidden hover:text-sun md:block" href="#proof">Why trust it</a>
            <a className="hidden hover:text-sun md:block" href="#privacy">Privacy</a>
            <Link href="/app" className="inline-flex h-11 items-center rounded-lg bg-white px-5 font-bold text-ink outline-none hover:bg-sun focus-visible:ring-4 focus-visible:ring-sun">
              Open the app
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="overflow-hidden bg-ink text-white">
          <div className={cn(WRAP, "pt-12 pb-16 lg:pt-20 lg:pb-24")}>
            <h1 className="font-heading text-[clamp(3.4rem,8.6vw,8.2rem)] leading-[0.88] font-extrabold tracking-[-0.01em]">
              Know what to ask <br className="hidden sm:block" />
              <span className="text-sun">before you give a price.</span>
            </h1>
            <div className="mt-10 grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
              <p className="max-w-2xl text-xl leading-relaxed text-[#e2d8f3]">
                BriefReady is for freelancers and small teams who build websites and apps. Paste a client’s vague message, and get back a clear brief and the right questions to send.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/app" className={YELLOW}>
                  Check a message
                </Link>
                <Link href="/app?sample=0" className={cn(CTA, "border-2 border-white/60 hover:border-white focus-visible:ring-sun")}>
                  See an example
                </Link>
              </div>
            </div>

            <div className="mt-14 grid items-start gap-5 lg:mt-20 lg:grid-cols-12">
              <figure className="lg:col-span-7">
                <figcaption className="mb-2 text-[#cbbbe6]">Your client writes</figcaption>
                <p className="rounded-3xl rounded-bl-md bg-white p-6 font-client text-[1.45rem] leading-[1.65] text-ink sm:p-9 sm:text-[1.9rem]">
                  Hey, we need a <Pen i={0} unclear>modern</Pen> <Pen i={1}>website for our bakery</Pen> <Pen i={2} unclear>quickly</Pen>. It should <Pen i={3}>show our menu</Pen>, let customers{" "}
                  <Pen i={4}>order a cake online</Pen>, and <Pen i={5}>go live before Diwali</Pen>. <Pen i={6}>We have our logo</Pen>.
                </p>
                <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[#e2d8f3]">
                  <span><b className="text-mint">Green</b> is confirmed</span>
                  <span><b className="text-sun">Yellow</b> is unclear</span>
                  <span>Payments, budget and five more are <b className="text-white">missing</b></span>
                </p>
              </figure>
              <figure className="arrive lg:col-span-5 lg:mt-24">
                <figcaption className="mb-2 text-right text-[#cbbbe6]">You send back</figcaption>
                <div className="rounded-3xl rounded-br-md bg-sun p-6 text-lg leading-snug text-ink sm:p-8">
                  <p>To give you the right price and date, could you please answer these?</p>
                  <ol className="mt-4 grid list-decimal gap-3 pl-5 font-semibold">
                    <li>Who will supply the photos, prices and text, and when?</li>
                    <li>Should customers pay online, or on pickup or delivery?</li>
                    <li>Which pages or screens do you need?</li>
                  </ol>
                </div>
              </figure>
            </div>
          </div>
        </section>

        <section id="unlock" className="scroll-mt-18 bg-sun py-16 lg:py-24">
          <div className={WRAP}>
            <h2 className={H2}>Ask the question that unlocks the most work.</h2>
            <p className="mt-5 mb-10 max-w-2xl text-xl leading-relaxed">
              Few clients will answer twenty questions. BriefReady writes seven at most, and puts the one holding up the most work first. Try it with the bakery.
            </p>
            <UnlockDemo />
          </div>
        </section>

        <section id="proof" className="scroll-mt-18 py-16 lg:py-24">
          <div className={cn(WRAP, "grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-20")}>
            <div>
              <h2 className={H2}>A guess never becomes a fact.</h2>
              <p className="mt-6 text-xl leading-relaxed">
                AI can fill a gap without telling you. So in BriefReady the AI only suggests. Our own rules check each suggestion against the client’s words, and they decide the label.
              </p>
              <p className="mt-4 text-xl leading-relaxed">If the words do not support it, it becomes a question for your client.</p>
            </div>
            <dl className="self-center text-lg">
              <div className="border-t-2 border-ink py-5">
                <dt className="text-muted-foreground">The client wrote</dt>
                <dd className="mt-1 font-client text-3xl">
                  “<mark className="rounded-[3px] bg-mint px-[0.12em] text-ink">order a cake online</mark>”
                </dd>
              </div>
              <div className="border-t border-border py-5">
                <dt className="text-muted-foreground">An AI could conclude</dt>
                <dd className="mt-1 font-client text-3xl line-through decoration-alarm decoration-[3px]">Customers pay online</dd>
              </div>
              <div className="border-y border-border py-5">
                <dt className="text-muted-foreground">BriefReady says</dt>
                <dd className="mt-2">
                  <span className="rounded border-2 border-dashed border-alarm px-2.5 py-0.5 font-bold text-alarm">Missing</span>
                  <span className="mt-2 block text-2xl font-bold">Should customers pay online, or on pickup or delivery?</span>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="bg-secondary py-16 lg:py-24">
          <div className={WRAP}>
            <h2 className={H2}>Clients write how they talk.</h2>
            <p className="mt-5 max-w-2xl text-xl leading-relaxed">Open any of these in the app.</p>
            <ul className="mt-10 grid gap-8">
              {TALK.map((t, i) => (
                <li key={t.sample} className={cn("grid items-center gap-4 lg:grid-cols-[1.35fr_1fr] lg:gap-12", i === 1 && "lg:ml-24", i === 2 && "lg:ml-48")}>
                  <Link
                    href={`/app?sample=${t.sample}`}
                    className="block rounded-3xl rounded-bl-md bg-white p-6 font-client text-2xl leading-snug outline-none hover:bg-ink hover:text-white focus-visible:ring-4 focus-visible:ring-ring"
                  >
                    {t.text}
                  </Link>
                  <p className="text-lg leading-relaxed">{t.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="privacy" className="scroll-mt-18 py-16 lg:py-24">
          <div className={cn(WRAP, "grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-20")}>
            <h2 className={H2}>Your client’s words stay yours.</h2>
            <dl className="grid gap-6 text-lg leading-relaxed">
              {[
                ["No account", "Open it and paste. There is nothing to sign up for."],
                ["No copy on our side", "Your draft is saved in your own browser. We have no database of messages."],
                ["You send every message", "BriefReady never contacts your client. You copy the questions and send them yourself."],
                ["What Google sees", "The text may go to Google’s Gemini API to be read. We ask it not to store the request, but on its free tier Google may still use text to improve its products. Remove private details first."],
              ].map(([t, d]) => (
                <div key={t} className="grid gap-1 border-t border-border pt-5 sm:grid-cols-[210px_1fr] sm:gap-6">
                  <dt className="font-bold">{t}</dt>
                  <dd>{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bg-ink py-20 text-white lg:py-28">
          <div className={cn(WRAP, "flex flex-wrap items-end justify-between gap-10")}>
            <h2 className={cn(H2, "max-w-3xl lg:text-8xl")}>
              Got a vague message? <span className="text-sun">Paste it in.</span>
            </h2>
            <Link href="/app" className={YELLOW}>
              Check a message
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/20 bg-ink py-10 text-[#e2d8f3]">
        <div className={cn(WRAP, "flex flex-wrap items-center justify-between gap-6")}>
          <div className="flex items-center gap-3">
            <Mark dark />
            <p>
              <b className="text-white">BriefReady</b>
              <br />
              Built by Team Hack2skill for the MeetAndHack Hackathon
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-2 font-semibold">
            <a className="hover:text-white" href="#unlock">How it works</a>
            <a className="hover:text-white" href="#proof">Why trust it</a>
            <a className="hover:text-white" href="#privacy">Privacy</a>
            <Link className="hover:text-white" href="/app">Open the app</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
