import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Turn } from "@/lib/chat/prompt";

type AiBinding = { run(model: string, input: unknown): Promise<unknown> };
export const CHAT_MODEL = "@cf/meta/llama-3.1-8b-instruct";

/** Ask Cloudflare Workers AI. Returns null when the binding is missing, slow or fails, so the caller can answer from the help articles instead. */
export let lastAiStatus = "unused";
export async function askAi(system: string, turns: Turn[]): Promise<string | null> {
  lastAiStatus = "no-binding";
  try {
    const ai = (getCloudflareContext().env as { AI?: AiBinding }).AI;
    if (!ai) return null;
    const run = ai.run(CHAT_MODEL, { messages: [{ role: "system", content: system }, ...turns], max_tokens: 320, temperature: 0.2 });
    const out = await Promise.race([run, new Promise<null>((r) => setTimeout(() => r(null), 12000))]);
    lastAiStatus = out ? "ok" : "timeout";
    const text = out && typeof out === "object" ? (out as { response?: unknown }).response : null;
    return typeof text === "string" && text.trim() ? text.trim() : null;
  } catch (e) { lastAiStatus = `error: ${e instanceof Error ? e.message.slice(0, 120).replace(/[^\w .:-]/g, " ") : "unknown"}`; return null; }
}
