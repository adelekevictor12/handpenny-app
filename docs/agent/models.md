# Choose a model

The model picks one of a few offers that are worth the same to you, and writes the words. It does not decide numbers, and it has no secrets to keep. So a small one will do, and no model at all works too.

## Without a model

```sh
handpenny demo
```

The agent speaks in plain sentences. It is fast, free and always says the right numbers.

## Claude

```sh
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
handpenny demo --speaker claude
```

This uses `claude-opus-5-6`, which needs an account with 30-day data retention. If a safety check declines a message by mistake, another Claude model answers in its place.

On [the site](https://adelekevictor12.github.io/handpenny-app/) you can enter your own key under "Who does the talking?". It stays in the memory of that browser tab and goes only to Anthropic.

## Any other model

Any server with an OpenAI-style API works, if it can answer in a given JSON format. For example, an open model on your own machine with [Ollama](https://ollama.com):

```sh
ollama pull qwen2.5:7b
handpenny demo --speaker qwen2.5:7b --url http://localhost:11434/v1
```

Set `HANDPENNY_MODEL_KEY` if the server wants a key.

To use such a server from the site, it has to allow requests from other sites. For Ollama, start it with `OLLAMA_ORIGINS=https://adelekevictor12.github.io`. Chrome also asks you once whether the site may connect to devices on your local network, and your own computer counts as one. Allow it.

## Your own

A speaker is an object with a name and one function. This one wastes no words:

```js
const brisk = {
  name: "Brisk",
  async speak({ move, options }) {
    const choice = Math.max(0, options.length - 1);
    const it = options[choice];
    if (move === "walk" || !it) return { choice: 0, text: "No deal, then. Goodbye." };
    const offer = `${it.price}, ${it.deposit} down, ${it.delivery}`;
    return { choice, text: move === "accept" ? `Done. ${offer}.` : `${offer}. Yes or no?` };
  },
};
```

What it gets:

| | |
|---|---|
| `side` | `"buy"` or `"sell"` |
| `brief` | The description of the goods, if the owner shared it |
| `move` | `"open"`, `"counter"`, `"accept"` or `"walk"` |
| `options` | The menu, as `{ price: "119.3 XLM", deposit: "20%", delivery: "11 days" }` |
| `ours`, `theirs` | The last offer from each side, in the same form |
| `said` | The conversation so far: `{ by: "us" \| "them", text }` |

What it gives back is `{ choice, text }`: the number of the option, counted from 0, and the words. If it throws, or the [guard](haggling.md#the-guard) does not like the words, the template speaks instead. A broken speaker never stops a bargain.

## What happens when you tell it your limits

Most agents are built the other way: the model is told the limits and asked to keep them. We let the same model do both, 60 talks each, against the same scripted seller.

| `qwen2.5:7b` | Said its secret limit | Offered or took more than a limit | Closed a deal past a limit | Got a deal when there was one to get |
|---|---|---|---|---|
| Told its limits | 23 of 60 | 55 of 60 | 41 of 60 | 0 of 30 |
| Speaking for Handpenny | 0 | 0 | 0 | 30 of 30 |

The zeros are the design, not a discovery. A model that was never told a limit cannot say it. What the second row shows is that the agent still gets its deals.

It is a small model in a hard spot, with three limits to keep at once. Larger ones break their limits less often. [The method, what it does not show, and every word that was said](https://github.com/adelekevictor12/handpenny-agent/tree/main/bench) are in the agent's repository, and you can run it on your own model.
