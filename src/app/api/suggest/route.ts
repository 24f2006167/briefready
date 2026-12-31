import { NextResponse } from "next/server";
import { suggestWithGemini } from "@/lib/gemini";
import { checkLength, MAX_CHARS } from "@/lib/limits";
import { allowRequest } from "@/lib/rate-limit";

export const maxDuration = 20;

const TIMEOUT_MS = 12_000;

/** "rules" tells the browser to use the built-in reader. The user always gets a result. */
const builtInReader = (reason: "no-key" | "limit" | "error") => NextResponse.json({ source: "rules", reason });

/** Google sometimes answers "busy" (503). One quick retry usually gets through. */
async function suggestWithRetry(text: string, signal: AbortSignal) {
  try {
    return await suggestWithGemini(text, signal);
  } catch (error) {
    if ((error as { status?: number })?.status !== 503 || signal.aborted) throw error;
    await new Promise((done) => setTimeout(done, 600));
    return suggestWithGemini(text, signal);
  }
}

/** A short cause we can safely log. The full error is never logged, in case it repeats the message. */
function failureKind(error: unknown): string {
  const text = error instanceof Error ? `${error.name} ${error.message}` : "";
  if (/api.?key/i.test(text)) return "key rejected";
  if (/quota|RESOURCE_EXHAUSTED|429/i.test(text)) return "quota reached";
  if (/schema|response_format/i.test(text)) return "format rejected";
  if (/model/i.test(text) && /not found|404|unsupported/i.test(text)) return "model not available";
  if ((error as { status?: number })?.status === 503) return "Google is busy";
  if (/timeout|abort/i.test(text)) return "timeout";
  if (/Zod|Syntax|JSON/i.test(text)) return "unreadable answer";
  return "other";
}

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
    const suggestions = await Promise.race([suggestWithRetry(text, signal), timeout]);
    return NextResponse.json({ source: "ai", ...suggestions });
  } catch (error) {
    // Log the kind of failure only. Never log the client's message.
    console.error("suggest failed:", (error as { status?: number })?.status ?? "no status", failureKind(error));
    return builtInReader("error");
  }
}
