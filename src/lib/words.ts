/** Small pieces of text that appear all over the app. Nothing here loads the Stellar SDK. */
import type { Numbers, Side } from "@handsel/sdk";

/** "GABC...WXYZ" */
export const short = (id: string) => (id.length > 14 ? `${id.slice(0, 4)}…${id.slice(-4)}` : id);

export const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;

/** Part of the way from one set of numbers to another, rounded towards the first. */
export function partWay(from: Numbers, to: Numbers, share: number): Numbers {
  const at = (field: keyof Numbers) => from[field] + Math.trunc((to[field] - from[field]) * share);
  return { price: at("price"), deposit: at("deposit"), days: at("days") };
}

/** What each side would rather avoid, for labels on a limit. */
export const LIMIT_WORDS: Record<Side, Record<keyof Numbers, string>> = {
  buy: {
    price: "The most you would pay",
    deposit: "The most you would pay up front",
    days: "The longest you would wait",
  },
  sell: {
    price: "The least you would take",
    deposit: "The least you need up front",
    days: "The least time you need to deliver",
  },
};

/** Prices in the demo are in tenths of an XLM. */
export const xlm = (price: number) =>
  `${(price / 10).toLocaleString("en-US", { maximumFractionDigits: 1 })} XLM`;

export const inWords = ({ price, deposit, days }: Numbers) =>
  `${xlm(price)}, ${deposit}% up front, ${plural(days, "day")}`;

export const when = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

/** "3 days", "1 hour", "45 seconds" */
export function duration(seconds: number): string {
  for (const [size, name] of [
    [86_400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ] as const) {
    if (seconds >= size && seconds % size === 0) return plural(seconds / size, name);
  }
  return seconds > 7200 ? plural(Math.round(seconds / 3600), "hour") : plural(seconds, "second");
}

/** One sentence for a person, from anything that was thrown. */
export function sayError(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  return text.charAt(0).toUpperCase() + text.slice(1);
}
