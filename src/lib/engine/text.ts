/** Small text helpers shared by every check. They work on any script, not only English. */

const FOLD: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u00a0": " ",
};

/** Same-length folding, so positions in the folded text match the original. */
export function fold(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const mapped = FOLD[ch] ?? (/\s/.test(ch) ? " " : ch.toLowerCase());
    out += mapped.length === 1 ? mapped : ch;
  }
  return out;
}

export interface Span {
  start: number;
  end: number;
}

const isWordChar = (ch: string | undefined) => !!ch && /[\p{L}\p{N}\p{M}]/u.test(ch);

/**
 * Find a quote in the text. Case, curly quotes and extra spaces are ignored,
 * but the words must match exactly and must not start or end inside a word.
 */
export function findQuote(text: string, quote: string, from = 0): Span | null {
  const wanted = fold(quote)
    .trim()
    .replace(/^["']+|["'.,;:!?]+$/g, "")
    .trim();
  if (!wanted) return null;
  const pattern = wanted
    .split(/ +/)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(" +");
  const re = new RegExp(pattern, "g");
  const folded = fold(text);
  re.lastIndex = from;
  let m: RegExpExecArray | null;
  while ((m = re.exec(folded))) {
    const start = m.index;
    const end = start + m[0].length;
    const cutsStart = isWordChar(folded[start]) && isWordChar(folded[start - 1]);
    const cutsEnd = isWordChar(folded[end - 1]) && isWordChar(folded[end]);
    if (!cutsStart && !cutsEnd) return { start, end };
    re.lastIndex = start + 1;
  }
  return null;
}

/** Split into clauses with positions. Dots inside numbers and web addresses do not split. */
export function clauses(text: string): (Span & { text: string })[] {
  const out: (Span & { text: string })[] = [];
  const re = /[\n;!?,]|\.(?=\s|$)|\s(?:and|plus|but|aur|lekin)\s/gi;
  let last = 0;
  const push = (s: number, e: number) => {
    while (s < e && /\s/.test(text[s])) s++;
    while (e > s && /[\s.]/.test(text[e - 1])) e--;
    if (e > s) out.push({ start: s, end: e, text: text.slice(s, e) });
  };
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[0] === "," && /\d/.test(text[m.index - 1] ?? "") && /\d/.test(text[m.index + 1] ?? "")) continue;
    push(last, m.index);
    last = m.index + m[0].length;
    // Step back so "a and b and c" sees the space that starts the next joiner.
    if (/\s$/.test(m[0]) && m[0].length > 1) {
      re.lastIndex = last - 1;
    }
  }
  push(last, text.length);
  return out;
}

/** The full sentence around a position, used to look for "maybe" and "not". */
export function sentenceAt(text: string, start: number, end: number): string {
  const isBreak = (i: number) =>
    /[\n!?]/.test(text[i]) || (text[i] === "." && (i + 1 >= text.length || /\s/.test(text[i + 1])));
  let s = start;
  while (s > 0 && !isBreak(s - 1)) s--;
  let e = end;
  while (e < text.length && !isBreak(e)) e++;
  return text.slice(s, e);
}

const STOP = new Set(
  ("a an the and or of to for in on at by with our your my we i you they it its is are be will should must can " +
    "need needs want wants have has let that this from as also please them their us me").split(" "),
);

/** Very light stemming so "orders" matches "order". It never maps between different ideas. */
function stem(w: string): string {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  if (w.length > 4 && w.endsWith("e")) return w.slice(0, -1);
  return w;
}

export function meaningfulWords(text: string): string[] {
  return (fold(text).match(/[\p{L}\p{N}\p{M}]+/gu) ?? []).filter((w) => !STOP.has(w)).map(stem);
}

/** Words in `value` that the quote does not contain. */
export function addedWords(value: string, quote: string): string[] {
  const inQuote = new Set(meaningfulWords(quote));
  return meaningfulWords(value).filter((w) => !inQuote.has(w));
}

/** Phones type curly apostrophes. Same length as the original, so positions still line up. */
export const plainQuotes = (text: string) => text.replace(/[\u2018\u2019\u02BC]/g, "'").replace(/[\u201C\u201D]/g, '"');
