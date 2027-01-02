/** What agents say to each other, one below the other. */
import type { Side } from "@handpenny/sdk";
import type { ReactNode } from "react";

export interface Line {
  by: Side;
  who: string;
  text: string;
  /** The offer that was signed with these words, ready to show. */
  signed?: string | undefined;
  /** Why the guard did not use the model's own words. */
  replaced?: string | undefined;
}

export function Said({ lines, children }: { lines: Line[]; children?: ReactNode }) {
  return (
    <ol className="said" aria-live="polite" aria-label="What the agents say">
      {lines.map(({ by, who, text, signed, replaced }, i) => (
        // Lines are only ever added at the end, so their place is a good key.
        <li key={i} className={by}>
          <b>{who}</b>
          <p>{text}</p>
          {signed && <small className="signed">signed: {signed}</small>}
          {replaced && <small>The guard changed its words, because {replaced}.</small>}
        </li>
      ))}
      {children}
    </ol>
  );
}
