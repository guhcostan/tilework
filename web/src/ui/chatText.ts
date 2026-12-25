// Pure helpers for showing chat messages.

export interface TextPart {
  text: string;
  /** Set when this part is a web address. */
  href?: string;
}

/** Splits a message into plain text and http(s) links. Nothing else ever becomes a link. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let at = 0;
  for (const m of text.matchAll(/https?:\/\/[^\s<>"]+/gi)) {
    let url = m[0].replace(/[.,;:!?'*]+$/, ""); // punctuation that ends the sentence, not the address
    // "(see https://a.b/c)" ends before the bracket, "https://a.b/c_(d)" keeps it
    while (url.endsWith(")") && url.split(")").length > url.split("(").length) url = url.slice(0, -1).replace(/[.,;:!?]+$/, "");
    if (!URL.canParse(url)) continue;
    if (m.index > at) parts.push({ text: text.slice(at, m.index) });
    parts.push({ text: url, href: url });
    at = m.index + url.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** Local calendar day of a timestamp, to know where a new day starts. */
export const dayOf = (ts: number) => new Date(ts).toDateString();
