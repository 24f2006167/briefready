import { NextResponse } from "next/server";
import { suggestWithGemini } from "@/lib/gemini";
import { checkLength, MAX_CHARS } from "@/lib/limits";
import { allowRequest } from "@/lib/rate-limit";

export const maxDuration = 20;

const TIMEOUT_MS = 12_000;

/** "rules" tells the browser to use the built-in reader. The user always gets a result. */
const builtInReader = (reason: "no-key" | "limit" | "error") => NextResponse.json({ source: "rules", reason });

export async function POST(request: Request) {
  const size = Number(request.headers.get("content-length") ?? 0);
  if (size > MAX_CHARS * 6) return NextResponse.json({ error: "That message is too long." }, { status: 413 });

  let text: unknown;
  try {
    text = ((await request.json()) as { text?: unknown } | null)?.text;
  } catch {
    return NextResponse.json({ error: "The request was not valid." }, { status: 400 });
  }
  if (typeof text !== "string") return NextResponse.json({ error: "The request was not valid." }, { status: 400 });
  const problem = checkLength(text, "message");
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  if (!process.env.GEMINI_API_KEY) return builtInReader("no-key");
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allowRequest(visitor)) return builtInReader("limit");

  // Stops the request itself, and the race covers a client that ignores the signal.
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const timeout = new Promise<never>((_, fail) => signal.addEventListener("abort", () => fail(new Error("timeout")), { once: true }));
  try {
    const suggestions = await Promise.race([suggestWithGemini(text, signal), timeout]);
    return NextResponse.json({ source: "ai", ...suggestions });
  } catch (error) {
    // Log the kind of failure only. Never log the client's message.
    console.error("suggest failed:", error instanceof Error ? error.name : "unknown", (error as { status?: number })?.status ?? "");
    return builtInReader("error");
  }
}
