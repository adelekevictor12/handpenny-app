# Contributing

Handsel is three repositories. Each one has a `CONTRIBUTING.md` with the details, and an `AGENTS.md` that describes the code for people and for coding assistants. This page is about how they fit together.

| Repository | What is in it | Language | Checks that must be green |
|---|---|---|---|
| [handsel-contracts](https://github.com/adelekevictor12/handsel-contracts) | The contract, its specification and the sealing scheme | Rust | `test`, `wasm` |
| [handsel-agent](https://github.com/adelekevictor12/handsel-agent) | The SDK, the agent and the benchmark | TypeScript | `test` |
| [handsel-app](https://github.com/adelekevictor12/handsel-app) | The web app and these pages | TypeScript, React | `test` |

![How the three repositories depend on each other](assets/parts.svg)

The app uses the SDK and the agent. Those two use the contract. Nothing points the other way, so you can work on the contract without looking at the rest.

## Set up all three

You need [Node](https://nodejs.org) 22.18 or later. For the contract you need [Rust](https://rustup.rs) too.

```sh
mkdir handsel && cd handsel
git clone https://github.com/adelekevictor12/handsel-contracts
git clone https://github.com/adelekevictor12/handsel-agent
git clone https://github.com/adelekevictor12/handsel-app

(cd handsel-agent && npm ci && npm run demo)
(cd handsel-app && npm ci && npm run dev)
```

`npm run demo` strikes a real bargain on testnet and prints every offer. If it works, your set-up is fine. It needs no keys and no money.

The app normally uses a released version of the SDK and the agent. To use the folder next to it instead, so that you see a change in both at once:

```sh
cd handsel-app
HANDSEL_AGENT=../handsel-agent npm run dev
```

## Find something to do

Every issue says what should change, how to tell that it is done, and which files to start with. The labels say how big it is:

| Label | Roughly |
|---|---|
| `complexity: trivial` | One or two files, and you know what to write after reading them |
| `complexity: medium` | You have to understand one part of the code |
| `complexity: high` | You have to make a decision that other parts depend on |

Comment on the one you want and wait to be assigned. During a [Stellar Wave](https://www.drips.network/wave), apply through Drips instead, or the points do not count.

Issues: [contracts](https://github.com/adelekevictor12/handsel-contracts/issues) · [agent](https://github.com/adelekevictor12/handsel-agent/issues) · [app](https://github.com/adelekevictor12/handsel-app/issues)

## Three things that will be declined

- **A model that decides a number.** The strategist decides and the model finds the words. The [benchmark](agent/models.md) shows what happens otherwise.
- **Anything that shows an owner's limit** to an agent, to the other side, to a log or to a server.
- **An admin, a fee, a pause or an upgrade** in the contract. Users are promised that none of these exists.

## A change that needs more than one repository

Start at the bottom and work up. For a new contract function that would be:

1. **handsel-contracts:** change `SPEC.md` first, then the code. Deploy a copy for yourself with [`scripts/deploy.sh`](contract/deploy.md).
2. **handsel-agent:** add the call to `packages/sdk/src/client.ts`, and point `network.ts` at your copy while you work.
3. **handsel-app:** run it with `HANDSEL_AGENT=../handsel-agent`.

Open one pull request for each repository, and write `Depends on` with a link in the later ones. They are merged in the same order.

## Settings

Nothing has to be set to run any of it. These change something:

| Variable | Where | What for |
|---|---|---|
| `HANDSEL_AGENT_KEY` | agent | The agent's secret key, if it is not in the seat file |
| `HANDSEL_MODEL_KEY` | agent | A key for the model server, if it needs one |
| `ANTHROPIC_API_KEY` | agent | For `--speaker claude`, if you did not sign in with `ant auth login` |
| `HANDSEL_AGENT` | app | Use the SDK and the agent from this folder, not the released ones |
| `BASE_PATH` | app, build | The path the site is served under, such as `/handsel-app/` |
| `SITE_URL` | app, build | The full address, for the preview picture in chats |
| `BASE_URL` | app, browser tests | Test a site that is already running |
| `BROWSER_CHANNEL` | app, browser tests | Use an installed browser, for example `msedge` |
| `STELLAR` | contracts, scripts | The path of stellar-cli, if it is not on `PATH` |

## Change these pages

They are plain Markdown, in the [`docs`](https://github.com/adelekevictor12/handsel-app/tree/main/docs) folder of the app's repository. The menu is [`SUMMARY.md`](https://github.com/adelekevictor12/handsel-app/blob/main/docs/SUMMARY.md).

```sh
npm run docs:dev
```

Write the way you would explain it to a colleague. If a page shows code or a number, run it first.

## Found a hole?

Do not open an issue. Use **Report a vulnerability** on the Security tab of the repository, which only the maintainer can read. The contract and the sealing scheme matter most.
