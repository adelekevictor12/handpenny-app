/**
 * What an agent that is out has to tell its owner, wherever on the site they are. In a
 * file of its own, because every page shows it, and the home page loads no Stellar code.
 */
import { useSyncExternalStore } from "react";

export type News = "asking" | "back";

let news: ReadonlyMap<number, News> = new Map();
const listeners = new Set<() => void>();

/** The news from the agent of one mandate. Nothing takes back what it said before. */
export function announce(mandate: number, what?: News): void {
  if (news.get(mandate) === what) return;
  const next = new Map(news);
  if (what) next.set(mandate, what);
  else next.delete(mandate);
  news = next;
  for (const changed of listeners) changed();
}

export const useNews = (): ReadonlyMap<number, News> =>
  useSyncExternalStore(
    (changed) => {
      listeners.add(changed);
      return () => listeners.delete(changed);
    },
    () => news,
  );
