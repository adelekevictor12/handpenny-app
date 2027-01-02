/** News from an agent that is out, for an owner who is looking at another page. */
import { useEffect } from "react";
import { announce, type News, useNews } from "../lib/news.ts";
import { link } from "../lib/router.ts";

const WORDS: Record<News, [string, string]> = {
  asking: ["needs more room.", "Answer it"],
  back: ["came back.", "See what it did"],
};
const TITLE = document.title;

/** `here` is the mandate whose page is open. That page says it all by itself. */
export function Notice({ here }: { here: number | undefined }) {
  const news = useNews();
  const asking = [...news.values()].includes("asking");
  // The title is all they see while they are in another tab of their browser.
  useEffect(() => {
    document.title = asking ? "Your agent is asking you" : TITLE;
  }, [asking]);
  useEffect(() => {
    if (here !== undefined && news.get(here) === "back") announce(here);
  }, [here, news]);
  return (
    <div className="news" role="status">
      {[...news]
        .filter(([mandate]) => mandate !== here)
        .map(([mandate, what]) => (
          <a key={mandate} href={link(["mandate", String(mandate)])}>
            Your agent for mandate {mandate} {WORDS[what][0]} <b>{WORDS[what][1]}</b>
          </a>
        ))}
    </div>
  );
}
