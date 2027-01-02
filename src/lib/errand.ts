/**
 * An agent that its owner sent from this browser. It goes on while they look at other
 * pages of the site, and ends when they close the tab.
 */
import {
  approach,
  clean,
  type Request,
  type Speaker,
  seatFile,
  shopAround,
  takeSeat,
} from "@handpenny/agent";
import {
  Authority,
  decodeOffer,
  type Mandate,
  type Numbers,
  type Side,
  secretFromJson,
} from "@handpenny/sdk";
import { useSyncExternalStore } from "react";
import { keptFrom } from "./addresses.ts";
import { handpenny } from "./chain.ts";
import { announce } from "./news.ts";
import { type KeptMandate, keepMandate, keptMandate } from "./store.ts";
import { sayError } from "./words.ts";

/** Another agent that can bargain with ours. */
export type Stall = Awaited<ReturnType<typeof approach>>;

/** Somebody said something. `who` is the mandate of the other agent. */
export interface Heard {
  who: number;
  by: Side;
  text: string;
  /** The offer that was signed, or the one that was taken. */
  numbers?: Numbers;
  /** Why the guard did not use the model's own words. */
  replaced?: string;
}

/** The agent is stuck with one of them, and waits for its owner. */
export interface Question extends Request {
  who: number;
}

export type End =
  | { at: "struck"; bargain: number; who: number }
  | { at: "nothing" }
  | { at: "stopped" }
  | { at: "failed"; message: string };

export interface Errand {
  /** The mandates of the agents it talks to. */
  others: number[];
  said: Heard[];
  /** Talks that broke, and why. */
  lost: { who: number; why: string }[];
  question?: Question | undefined;
  end?: End;
}

interface Running {
  state: Errand;
  stop: AbortController;
  reply?: ((further: Numbers | undefined) => void) | undefined;
}

const errands = new Map<number, Running>();
const listeners = new Set<() => void>();
const tell = () => {
  for (const changed of listeners) changed();
};

/** What the agent of one of our mandates is doing, if it was sent from here. */
export const useErrand = (mandate: number): Errand | undefined =>
  useSyncExternalStore(
    (changed) => {
      listeners.add(changed);
      return () => listeners.delete(changed);
    },
    () => errands.get(mandate)?.state,
  );

/** Ask before the tab is closed while an agent is out. */
addEventListener("beforeunload", (event) => {
  if ([...errands.values()].some(({ state }) => !state.end)) event.preventDefault();
});

const ALLOW =
  "If an agent is running there, your browser may be keeping this site from it. Allow the site to reach this computer, and try again.";

/** See who is at each address. Gives a talk, or the reason why there cannot be one. */
export async function visit(
  mandate: Mandate,
  urls: string[],
): Promise<{ url: string; stall?: Stall; problem?: string }[]> {
  const found = await Promise.allSettled(
    urls.map((url) => approach({ chain: handpenny, mine: mandate }, url)),
  );
  const kept = await Promise.all(urls.map((url) => keptFrom(url)));
  const seen = new Set<number>();
  return found.map((answer, i) => {
    const url = urls[i] ?? "";
    if (answer.status === "rejected") {
      const problem = clean(sayError(answer.reason));
      return { url, problem: kept[i] ? `${problem}. ${ALLOW}` : problem };
    }
    const { id } = answer.value.theirs;
    if (seen.has(id)) return { url, problem: `Mandate ${id} is in this list already` };
    seen.add(id);
    return { url, stall: answer.value };
  });
}

/** Send the agent to all of them. The page follows it with `useErrand`. */
export function send(mandate: Mandate, mine: KeptMandate, stalls: Stall[], speaker: Speaker): void {
  const { id, side } = mandate;
  const running: Running = {
    state: { others: stalls.map(({ theirs }) => theirs.id), said: [], lost: [] },
    stop: new AbortController(),
  };
  errands.set(id, running);
  tell();
  announce(id);
  const set = (change: Partial<Errand>) => {
    running.state = { ...running.state, ...change };
    tell();
  };
  const say = (line: Heard) => set({ said: [...running.state.said, line] });
  const secret = secretFromJson(mine.secret);

  async function askOwner(request: Request, { theirs }: Stall): Promise<Authority | undefined> {
    const past = (numbers: Numbers) => !Authority.grant(secret, request.edge).covers(numbers);
    // They may have made it a code in the meantime, or have given it everything already.
    const now = keptMandate(id)?.edge;
    if (now && past(now)) return Authority.grant(secret, now);
    if (!past(secret.limits)) return undefined;
    const answer = await new Promise<Numbers | undefined>((resolve) => {
      running.reply = resolve;
      set({ question: { ...request, who: theirs.id } });
      announce(id, "asking");
    });
    running.reply = undefined;
    announce(id);
    set({ question: undefined });
    if (!answer) return undefined;
    keepMandate({ ...(keptMandate(id) ?? mine), edge: answer });
    return Authority.grant(secret, answer);
  }

  async function run(): Promise<End> {
    const { agentKey, plan, brief, edge } = mine;
    const authority = Authority.grant(secret, edge);
    const seat = await takeSeat(seatFile({ mandate, agentKey, authority, plan, brief }), handpenny);
    const deal = await shopAround(seat, stalls, {
      speaker,
      signal: running.stop.signal,
      askOwner,
      onSaid({ theirs }, said) {
        const who = theirs.id;
        if (said.by === "us") {
          const { turn, numbers, inside } = said.step;
          const { replaced } = inside;
          say({ who, by: side, text: turn.text, ...pick({ numbers, replaced }) });
        } else {
          const { text, offer } = said.turn;
          say({ who, by: theirs.side, text: clean(text), ...pick({ numbers: numbersIn(offer) }) });
        }
      },
      onEnd({ theirs }, problem) {
        if (!problem) return;
        const why = clean(problem.message);
        set({ lost: [...running.state.lost, { who: theirs.id, why }] });
      },
    });
    return deal
      ? { at: "struck", bargain: deal.bargain, who: deal.talk.theirs.id }
      : { at: "nothing" };
  }

  run()
    .catch(
      (error: unknown): End =>
        running.stop.signal.aborted
          ? { at: "stopped" }
          : { at: "failed", message: sayError(error) },
    )
    .then((end) => {
      set({ end, question: undefined });
      // Whoever called it back knows already.
      announce(id, end.at === "stopped" ? undefined : "back");
    });
}

/** The owner lets the agent go this far, or says no. */
export const answer = (mandate: number, further?: Numbers) =>
  errands.get(mandate)?.reply?.(further);

export function callBack(mandate: number): void {
  errands.get(mandate)?.stop.abort();
  answer(mandate);
}

/** Leave out what is not there. */
function pick<T extends object>(fields: T): { [K in keyof T]?: NonNullable<T[K]> } {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined)) as {
    [K in keyof T]?: NonNullable<T[K]>;
  };
}

/** The numbers in an offer from a stranger. Our agent tells them if it cannot be read. */
function numbersIn(offer: string | undefined): Numbers | undefined {
  try {
    if (!offer) return undefined;
    const { price, deposit, days } = decodeOffer(offer).terms;
    return { price, deposit, days };
  } catch {
    return undefined;
  }
}
