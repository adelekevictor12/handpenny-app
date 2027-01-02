/** What an owner types to say where the other agents are. */

/** Somebody who types this means the computer in front of them. */
const HERE = /^(localhost|127\.0\.0\.1)$/;

/**
 * The addresses in a text, one on each line. Browsers and this site's own policy only let
 * the page call agents over https or on the same computer, so say that here, where the
 * reason is still known.
 */
export function readAddresses(text: string): string[] {
  const found = text.split(/[\s,]+/).filter(Boolean);
  if (found.length === 0) throw new Error("enter the address of an agent");
  return [...new Set(found.map(readAddress))];
}

function readAddress(text: string): string {
  const bare = !/^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  const here = HERE.test(text.split(/[:/]/, 1)[0] ?? "");
  let url: URL;
  try {
    url = new URL(bare ? `${here ? "http" : "https"}://${text}` : text);
  } catch {
    throw new Error(`"${text}" is not an address`);
  }
  const fine = url.protocol === "https:" || (url.protocol === "http:" && HERE.test(url.hostname));
  if (!fine) {
    throw new Error(`${text} has to start with https://, unless the agent runs on this computer`);
  }
  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}
