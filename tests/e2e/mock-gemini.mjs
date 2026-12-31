// Stands in for Google's API during tests, so they need no key and cost nothing.
import { createServer } from "node:http";

let last = null;
const busy = new Set();

const reply = (points, contradictions = []) => JSON.stringify({ points, contradictions });

createServer((req, res) => {
  const json = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (req.url === "/health") return json(200, { ok: true });
  if (req.url === "/last") return json(200, last);
  let raw = "";
  req.on("data", (d) => (raw += d));
  req.on("end", () => {
    last = { url: req.url, body: JSON.parse(raw) };
    // Google rejects length limits in the format, so the stand-in does too.
    if (/minLength|maxLength|\$schema/.test(JSON.stringify(last.body.response_format))) return json(400, { error: { code: 400, message: "unsupported schema", status: "INVALID_ARGUMENT" } });
    const input = String(last.body.input);
    if (input.includes("[broken-ai]")) return json(500, { error: { code: 500, message: "broken", status: "INTERNAL" } });
    if (input.includes("[quota]")) return json(429, { error: { code: 429, message: "quota", status: "RESOURCE_EXHAUSTED" } });
    if (input.includes("[busy-once]") && !busy.has(input)) {
      busy.add(input);
      return json(503, { error: { code: 503, message: "busy", status: "UNAVAILABLE" } });
    }
    if (input.includes("[slow]")) return; // never answers
    let text = reply([]);
    if (input.includes("[not-json]")) text = "Sure! Here is your brief.";
    if (input.includes("[wrong-shape]")) text = JSON.stringify({ points: [{ decision: "mood", quote: 7 }] });
    if (input.includes("bakery")) {
      // Two honest points and three guesses.
      text = reply([
        { decision: "project", value: "website for our bakery", quote: "website for our bakery" },
        { decision: "features", value: "show our menu", quote: "show our menu" },
        { decision: "features", value: "order a cake online", quote: "order a cake online" },
        { decision: "payments", value: "Online payment", quote: "order a cake online" },
        { decision: "budget", value: "Budget is 50,000", quote: "budget is 50,000" },
        { decision: "brand", value: "We have our logo and brand guide", quote: "We have our logo" },
      ]);
    }
    json(200, { id: "mock", status: "completed", steps: [{ type: "model_output", content: [{ type: "text", text }] }] });
  });
}).listen(4010);
