/** One struck bargain: where the money is, and what each side can do next. */
import {
  type Bargain,
  type Clock,
  decodeSettlement,
  encodeSettlement,
  hashText,
  isOpen,
  parseAmount,
  readSettlement,
  TESTNET,
  type TokenInfo,
} from "@handsel/sdk";
import { type FormEvent, useState } from "react";
import { handsel, ledgerIn, money, terms, useLoad, useWork } from "../lib/chain.ts";
import { link, shareable } from "../lib/router.ts";
import { newTestAccount, signerFor } from "../lib/signers.ts";
import { useKept } from "../lib/store.ts";
import { when } from "../lib/words.ts";
import { OnChain, Snippet, Trouble } from "../ui/bits.tsx";
import { STATE_WORDS, shortHash, Waiting, Work } from "./parts.tsx";

const DAY = 86_400;

interface Loaded {
  bargain: Bargain;
  token: TokenInfo;
  clock: Clock;
}

export function BargainPage({ id, proposal }: { id: number; proposal: string | null }) {
  const { data, error, reload } = useLoad<Loaded>(async () => {
    const [bargain, clock] = await Promise.all([handsel.bargain(id), handsel.clock()]);
    if (!bargain) throw new Error(`there is no bargain ${id}. It may have ended long ago`);
    return { bargain, clock, token: await handsel.token(bargain.token) };
  }, `bargain ${id}`);
  if (!data) return <Waiting error={error} what={`bargain ${id}`} />;

  const { bargain, token } = data;
  // The price is in token units already, so a step of one unit gives it back.
  const { price, deposit, held, state } = bargain;
  const rest = state.kind === "paid" ? "paid" : isOpen(bargain) ? "held" : "back";
  return (
    <>
      <header className="page">
        <p className="state">{STATE_WORDS[state.kind]}</p>
        <h1>
          Bargain {id}: {terms({ ...bargain.terms, price: 1 }, price, token)}
        </h1>
      </header>
      <div className="money" style={{ gridTemplateColumns: widths(bargain) }}>
        <span className="paid" />
        <span className={rest} />
      </div>
      <ul className="money-key">
        <li className="paid">{money(deposit, token)} at the handshake</li>
        <li className={rest}>{after(bargain, token)}</li>
      </ul>
      <dl className="facts">
        <dt>Buyer</dt>
        <dd>
          <OnChain kind="account" id={bargain.buyer} />
        </dd>
        <dt>Seller</dt>
        <dd>
          <OnChain kind="account" id={bargain.seller} />
        </dd>
        <dt>Struck</dt>
        <dd>{when(bargain.struckAt)}</dd>
        <dt>Delivery due by</dt>
        <dd>{when(bargain.dueAt)}</dd>
        {state.kind === "delivered" && (
          <>
            <dt>Said to be delivered</dt>
            <dd>{when(state.at)}</dd>
            <dt>Time to object ends</dt>
            <dd>{when(state.at + bargain.inspectSecs)}</dd>
          </>
        )}
        {bargain.evidence && (
          <>
            <dt>Hash of the delivery note</dt>
            <dd>
              <code>{shortHash(bargain.evidence)}</code>
            </dd>
          </>
        )}
        {bargain.objection && (
          <>
            <dt>Hash of the objection</dt>
            <dd>
              <code>{shortHash(bargain.objection)}</code>
            </dd>
          </>
        )}
      </dl>
      {isOpen(bargain) && held > 0n && (
        <Actions key={state.kind} {...data} proposal={proposal} reload={reload} />
      )}
    </>
  );
}

/** The deposit and the rest, as widths of the bar. */
const widths = ({ deposit, price }: Bargain) => {
  const share = Number((deposit * 1000n) / price);
  return `${share}fr ${1000 - share}fr`;
};

/** What became of the balance. */
function after({ state, held, price, deposit }: Bargain, token: TokenInfo): string {
  const balance = price - deposit;
  switch (state.kind) {
    case "paid":
      return balance > 0n ? `${money(balance, token)} on delivery` : "nothing left to pay";
    case "refunded":
      return `${money(balance, token)} went back to the buyer`;
    case "split":
      return `${money(state.toSeller, token)} to the seller, ${money(balance - state.toSeller, token)} back`;
    default:
      return `${money(held, token)} held by the contract`;
  }
}

function Actions({
  bargain,
  token,
  clock,
  proposal,
  reload,
}: Loaded & { proposal: string | null; reload: () => Promise<void> }) {
  const { id, state, buyer, seller, arbiter, held, dueAt, inspectSecs } = bargain;
  const { keys } = useKept();
  const { busy, error, run } = useWork();
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [sent, setSent] = useState<string>();

  const act = (what: string, work: () => Promise<unknown>) =>
    run(what, async () => {
      await work();
      await reload();
    });
  const button = (words: string, what: string, work: () => Promise<unknown>, main = false) => (
    <button
      type="button"
      className={main ? "main" : ""}
      disabled={busy !== undefined}
      onClick={() => act(what, work)}
    >
      {words}
    </button>
  );
  const split = () => {
    const toSeller = parseAmount(amount.replaceAll(",", ""), token.decimals);
    if (toSeller > held) throw new Error(`the contract only holds ${money(held, token)}`);
    return toSeller;
  };
  /** Whoever presses the button pays the small fee. A visitor gets a test account for it. */
  const anyone = () => {
    const known = [buyer, seller].find((owner) => keys[owner]);
    return known ? signerFor(known) : newTestAccount();
  };
  /** Someone with both keys is trying things out, so show them both sides. */
  const show = (address: string) => keys[address] !== undefined || !(keys[buyer] || keys[seller]);

  const windowEnds = state.kind === "delivered" ? state.at + inspectSecs : 0;
  const mayObject = state.kind === "delivered" && clock.now < windowEnds;
  const needsNote = state.kind === "struck" ? show(seller) : mayObject && show(buyer);
  return (
    <>
      {proposal && <Proposed {...{ bargain, token, proposal, reload }} />}
      <section>
        <h2>What now?</h2>
        {needsNote && (
          <label className="field">
            {state.kind === "struck" ? "Delivery note" : "What is wrong"}
            <input value={note} onChange={(event) => setNote(event.target.value)} />
            <small>Keep these exact words. Only their hash goes on the chain.</small>
          </label>
        )}
        <Work busy={busy} error={error} />
        {show(seller) && state.kind === "struck" && (
          <Choice who="If you are the seller" why="Starts the buyer’s time to object.">
            {button(
              "It is delivered",
              "Saying it is delivered",
              async () => handsel.deliver(await signerFor(seller), id, hashText(note)),
              true,
            )}
          </Choice>
        )}
        {show(buyer) && (
          <Choice
            who="If you are the buyer"
            why={
              state.kind === "struck"
                ? `If nothing comes by ${when(dueAt)}, you can take the balance back.`
                : state.kind === "delivered"
                  ? `You can object until ${when(windowEnds)}.`
                  : "You objected. Pay after all, or agree on a split."
            }
          >
            {button(
              `Pay the ${money(held, token)}`,
              "Paying the seller",
              async () => handsel.accept(await signerFor(buyer), id),
              true,
            )}
            {mayObject &&
              button("Object", "Objecting", async () =>
                handsel.object(await signerFor(buyer), id, hashText(note)),
              )}
            {state.kind === "struck" &&
              clock.now > dueAt &&
              button("Take the balance back", "Taking it back", async () =>
                handsel.reclaim(await signerFor(buyer), id),
              )}
          </Choice>
        )}
        {state.kind === "delivered" && !mayObject && (
          <Choice who="Anyone" why="The time to object is over, so the seller can be paid.">
            {button("Release the payment", "Paying the seller", async () =>
              handsel.claim(await anyone(), id),
            )}
          </Choice>
        )}
      </section>
      <section>
        <h2>Or split it</h2>
        <p>
          The buyer and the seller can share out the {money(held, token)} any way they both sign.
          {arbiter && state.kind === "objected" && " So can the arbiter, alone."}
        </p>
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void run("Signing", async () => {
              const toSeller = split();
              const signer = await signerFor(keys[seller] ? seller : buyer);
              const until = ledgerIn(await handsel.clock(), 3 * DAY);
              const signed = await handsel.proposeSplit(signer, id, toSeller, until);
              const query = { split: encodeSettlement(signed) };
              setSent(shareable(link(["bargain", String(id)], query)));
            });
          }}
        >
          <label className="field">
            To the seller
            <span className="unit">
              <input
                inputMode="decimal"
                required
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              {token.symbol}
            </span>
          </label>
          <div className="buttons">
            <button type="submit" disabled={busy !== undefined}>
              Propose this split
            </button>
            {arbiter &&
              state.kind === "objected" &&
              button("Decide it as the arbiter", "Splitting the balance", async () =>
                handsel.arbitrate(await signerFor(arbiter), id, split()),
              )}
          </div>
        </form>
        {sent && (
          <>
            <p>Signed. Send this link to the other owner. It is good for three days.</p>
            <Snippet text={sent} label="Copy the link" />
          </>
        )}
      </section>
    </>
  );
}

function Choice({ who, why, children }: { who: string; why: string; children: React.ReactNode }) {
  return (
    <div className="choice">
      <h3>{who}</h3>
      <p>{why}</p>
      <div className="buttons">{children}</div>
    </div>
  );
}

/** A split the other owner signed and sent here in the link. */
function Proposed({
  bargain: { id, buyer, seller, held },
  token,
  proposal,
  reload,
}: {
  bargain: Bargain;
  token: TokenInfo;
  proposal: string;
  reload: () => Promise<void>;
}) {
  const { busy, error, run } = useWork();
  let read: { toSeller: bigint; by: string };
  const where = { contract: TESTNET.contract, passphrase: TESTNET.passphrase };
  try {
    const settlement = decodeSettlement(proposal);
    const { by } = readSettlement(settlement, where);
    if (settlement.bargain !== id || (by !== buyer && by !== seller)) {
      throw new Error("it is for another bargain");
    }
    read = { toSeller: settlement.toSeller, by };
  } catch (problem) {
    return <Trouble>The split in this link cannot be used: {(problem as Error).message}.</Trouble>;
  }
  const { toSeller, by } = read;
  const other = by === buyer ? seller : buyer;
  return (
    <section className="proposed">
      <h2>{by === buyer ? "The buyer" : "The seller"} proposes a split</h2>
      <p>
        {money(toSeller, token)} to the seller, and {money(held - toSeller, token)} back to the
        buyer.
      </p>
      <Work busy={busy} error={error} />
      <div className="buttons">
        <button
          type="button"
          className="main"
          disabled={busy !== undefined}
          onClick={() =>
            run("Splitting the balance", async () => {
              await handsel.settle(await signerFor(other), decodeSettlement(proposal));
              await reload();
            })
          }
        >
          Agree, as the {by === buyer ? "seller" : "buyer"}
        </button>
      </div>
    </section>
  );
}
