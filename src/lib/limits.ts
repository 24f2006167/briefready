export const MIN_CHARS = 10;
export const MAX_CHARS = 6000;

/** Returns a message to show the user, or null when the text is fine. */
export function checkLength(text: string, what = "request"): string | null {
  const n = text.trim().length;
  if (n === 0) return `Paste the client's ${what} first.`;
  if (n < MIN_CHARS && what === "request") return "That is very short. Paste the whole message from your client.";
  if (n > MAX_CHARS) return `That is ${n.toLocaleString("en-IN")} characters. Please keep it under ${MAX_CHARS.toLocaleString("en-IN")}.`;
  return null;
}
