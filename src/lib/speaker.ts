/** Turns what the visitor picked into the thing that talks. */
import { chat, type Speaker, template } from "@handpenny/agent";
import type { SpeakerChoice } from "../demo/state.ts";

export async function speakerFor(choice: SpeakerChoice): Promise<Speaker> {
  if (choice.kind === "template") return template;
  if (choice.kind === "server") {
    return chat({ baseUrl: choice.url, model: choice.model, apiKey: choice.key || undefined });
  }
  const { claude } = await import("@handpenny/agent/claude");
  return claude({ apiKey: choice.key, dangerouslyAllowBrowser: true });
}
