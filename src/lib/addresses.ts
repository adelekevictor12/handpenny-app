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

/** What browsers call the permission to reach programs on the same computer. The new name first. */
const PERMISSIONS = ["loopback-network", "local-network-access"];

/**
 * Whether the browser may be what keeps this site from an agent on the same computer. It
 * asks the visitor first, and a page only learns that the call failed. Browsers that do not
 * know the permission give no hint.
 */
export async function keptFrom(
  url: string,
  page: string = location.hostname,
  permissions: Pick<Permissions, "query"> = navigator.permissions,
): Promise<boolean> {
  if (HERE.test(page) || !HERE.test(new URL(url).hostname)) return false;
  for (const name of PERMISSIONS) {
    const found = await permissions.query({ name: name as PermissionName }).catch(() => undefined);
    if (found) return found.state !== "granted";
  }
  return false;
}
