import { describe, expect, test } from "vitest";
import { analyse } from "@/lib/engine/analyse";
import { briefAsText, briefRows, questionsAsText } from "@/lib/engine/brief";
import { applyReply, reviewReply } from "@/lib/engine/reply";
import type { Candidate } from "@/lib/engine/types";
import { buildPlan, type BriefState } from "@/lib/engine/unlock";
import { SAMPLES } from "@/lib/samples";

const BAKERY = SAMPLES[0].text;
const state = (text: string, ai: Candidate[] | null = null, more: Partial<BriefState> = {}): BriefState => {
  const { points, contradictions } = analyse(text, ai && { points: ai });
  return { points, contradictions, edits: {}, added: [], removed: [], notNeeded: [], settled: [], ...more };
};
const labels = (s: BriefState, l: string) => briefRows(s).filter((r) => r.label === l);

describe("the bakery example from our Round 1 plan", () => {
  const s = state(BAKERY);
  const plan = buildPlan(s);

  test("gives 5 confirmed, 2 unclear and 7 missing", () => {
    expect(labels(s, "confirmed").map((r) => r.quote).sort()).toEqual(["We have our logo", "go live before Diwali", "order a cake online", "show our menu", "website for our bakery"]);
    expect(labels(s, "unclear").map((r) => [r.decision, r.quote])).toEqual([["style", "modern"], ["deadline", "quickly"]]);
    expect(labels(s, "missing").map((r) => r.decision).sort()).toEqual(["approvals", "budget", "content", "done", "hosting", "pages", "payments"]);
  });

  test("asks the seven questions in unlock order", () => {
    expect(plan.questions.map((q) => [q.id, q.unlocks.length])).toEqual([["content", 3], ["payments", 2], ["pages", 2], ["deadline", 1], ["hosting", 1], ["style", 1], ["closing", 0]]);
  });

  test("is 1 of 5 ready, then 3 of 5 after two answers", () => {
    expect([plan.ready, plan.lines.length, plan.next]).toEqual([1, 5, { after: 2, ready: 3 }]);
  });
});

describe("a wrong AI cannot get a guess into Confirmed", () => {
  const run = (points: Candidate[]) => analyse(BAKERY, { points });

  test("invented quotes are rejected", () => {
    const r = run([{ decision: "budget", value: "Budget is 50,000", quote: "our budget is 50,000" }]);
    expect(r.points.some((p) => p.decision === "budget")).toBe(false);
    expect(r.rejections[0].check).toBe("quote");
  });

  test("a real quote under the wrong topic is rejected", () => {
    const r = run([{ decision: "payments", value: "Online payment", quote: "order a cake online" }]);
    expect(r.points.some((p) => p.decision === "payments")).toBe(false);
    expect(r.rejections[0].check).toBe("topic");
  });

  test("added words are dropped and the client's words are kept", () => {
    const r = run([{ decision: "features", value: "order a cake online with home delivery", quote: "order a cake online" }]);
    expect(r.points.find((p) => p.quote === "order a cake online")?.value).toBe("order a cake online");
    expect(r.rejections[0].check).toBe("value");
  });

  test("background and complaints are not features", () => {
    const text = "We sell handmade bags. The menu is old. We need a website.";
    const r = analyse(text, { points: ["We sell handmade bags", "The menu is old"].map((q) => ({ decision: "features" as const, value: q, quote: q })) });
    expect(r.points.filter((p) => p.decision === "features")).toEqual([]);
    expect(r.rejections).toHaveLength(2);
  });

  test("vague words stay unclear even when the AI calls them a fact", () => {
    const r = run([{ decision: "style", value: "modern", quote: "modern" }, { decision: "deadline", value: "quickly", quote: "quickly" }]);
    for (const q of ["modern", "quickly"]) expect(r.points.find((p) => p.quote === q)?.label).toBe("unclear");
  });

  test("quotes match despite capitals, curly quotes and extra spaces", () => {
    const r = analyse("We don’t  need a Blog. Website for my Cafe", { points: [{ decision: "features", value: "we don't need a blog", quote: "we don't need a blog" }] });
    expect(r.points.find((p) => p.decision === "features")).toMatchObject({ quote: "We don’t  need a Blog", excluded: true });
  });
});

describe("reading the message", () => {
  test("dates about other things are not the deadline", () => {
    for (const t of ["I need a website. Call me on Friday.", "I need a website. We will send photos by Monday.", "I need a website. We have been open since 12 May 2010."])
      expect(analyse(t, null).points.some((p) => p.decision === "deadline")).toBe(false);
  });

  test("what people do is a feature, unless it only describes today", () => {
    const features = (m: string) => analyse(m, null).points.filter((p) => p.decision === "features").map((p) => p.quote);
    expect(features("Need website for my gym. Members book classes.")).toEqual(["Members book classes"]);
    expect(features("Need website for my gym. Members currently book by phone.")).toEqual([]);
  });

  test("a hedge stays attached to what it is about", () => {
    for (const t of ["Website for our fest. I think we also need tickets.", "Website for our cafe. Maybe a gallery.", "Website for our cafe. A gallery, if possible.", "Website for our cafe. Shayad gallery bhi."])
      expect(analyse(t, null).points.filter((p) => p.decision === "features").map((p) => p.label), t).toEqual(["unclear"]);
  });

  test("contradictions are flagged and turned into one question", () => {
    const s = state(SAMPLES[3].text);
    expect(s.contradictions).toHaveLength(2);
    expect(buildPlan(s).questions.filter((q) => q.text.includes("Which one is right?"))).toHaveLength(2);
  });

  test("Hinglish works, and an exclusion is not a feature request", () => {
    const s = state(SAMPLES[2].text);
    expect(labels(s, "unclear").map((r) => r.quote).sort()).toEqual(["jaldi", "simple"]);
    expect(labels(s, "confirmed").some((r) => r.decision === "budget" && r.quote!.includes("25k"))).toBe(true);
    expect(briefAsText(state("I need a website for my shop. No blog."))).toContain("Not included: No blog");
  });

  test("never more than seven questions", () => {
    for (const t of ["hello there my friend", ...SAMPLES.map((s) => s.text)]) expect(buildPlan(state(t)).questions.length).toBeLessThanOrEqual(7);
  });

  test("random and hostile text never crashes, and every quote is real", () => {
    const bits = ["website", "modern", "no", "₹", "by Friday", "\n", "।", "मुझे वेबसाइट चाहिए", "😀", "<script>alert(1)</script>", "pay", ",", ".", "maybe", "5 pages", "((", "\\", "aur", "k", "10", "“", "’", "\t", "İ", "ß"];
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
    for (let i = 0; i < 1500; i++) {
      const text = Array.from({ length: 1 + rnd(30) }, () => bits[rnd(bits.length)]).join(rnd(4) ? " " : "");
      const s = state(text);
      for (const p of s.points) expect(text.slice(p.start, p.end)).toBe(p.quote);
      buildPlan(s);
      briefAsText(s, true);
    }
  });

  test("a very long message is read quickly", () => {
    const t = performance.now();
    state("we need a website and photos by friday maybe, ".repeat(130).slice(0, 6000));
    state("a".repeat(6000));
    expect(performance.now() - t).toBeLessThan(1500);
  });
});

describe("client replies", () => {
  const s = state(BAKERY);
  const { questions } = buildPlan(s);
  const review = (t: string, st = s) => reviewReply(t, questions, st, null);

  test("numbered answers settle the matching question", () => {
    const r = review("1. We will send the photos and prices by Monday\n2. Cash on pickup\n3. Home, menu and order page");
    expect(r.changes.map((c) => [c.decision, c.kind])).toEqual([["content", "answers"], ["payments", "answers"], ["pages", "answers"]]);
    const next = applyReply(s, r.changes);
    expect(buildPlan(next).ready).toBeGreaterThan(buildPlan(s).ready);
    expect(labels(next, "confirmed").find((x) => x.decision === "payments")).toMatchObject({ source: "reply", quote: "Cash on pickup" });
  });

  test("a non-answer leaves the question open", () => {
    const r = review("1. not sure\n2. yes\n3. you decide\n4. asap");
    expect(r.changes).toEqual([]);
    expect(r.stillOpen).toHaveLength(4);
  });

  test("answers without numbers are read by topic", () => {
    const r = review("Budget is 40k. My sister will approve the design.");
    expect(r.changes.map((c) => c.decision).sort()).toEqual(["approvals", "budget"]);
  });

  test("a new date for a confirmed deadline is shown as a change, with the old words", () => {
    const r = review("We need it live by 10 March.");
    expect(r.changes[0]).toMatchObject({ kind: "changes", previous: "go live before Diwali" });
  });

  test("applying the same reply twice does not add it twice", () => {
    const t = "2. Cash on pickup";
    const once = applyReply(s, review(t).changes);
    const twice = applyReply(once, review(t, once).changes);
    expect(twice.points.length).toBe(once.points.length);
  });
});

describe("the copied brief", () => {
  test("keeps To be confirmed fields and marks our own wording", () => {
    const s = state(BAKERY, null, { added: [{ id: "x", decision: "budget", value: "40,000" }] });
    const text = briefAsText(s);
    expect(text).toContain("Payments: To be confirmed");
    expect(text).toContain("Budget: 40,000 (added by us)");
    expect(briefAsText(s, true)).toContain("## Deliverables checklist");
  });

  test("questions are numbered and ready to send", () => {
    expect(questionsAsText(buildPlan(state(BAKERY)).questions)).toMatch(/1\. Who will supply[\s\S]+7\. Before we start/);
  });
});
