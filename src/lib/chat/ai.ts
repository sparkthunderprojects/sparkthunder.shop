import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Turn } from "@/lib/chat/prompt";

type AiBinding = { run(model: string, input: unknown): Promise<unknown> };
/** Tried in order; a model Cloudflare retires is skipped, so chat keeps working while the list is updated. */
export const CHAT_MODELS = ["@cf/meta/llama-3.1-8b-instruct-fp8", "@cf/meta/llama-3.2-3b-instruct", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"];

/** What happened on the last call (shown in the x-chat-ai response header so a fallback can be explained). */
export let lastAiStatus = "unused";

/** Ask Cloudflare Workers AI. Returns null when the binding is missing, slow or fails, so the caller can answer from the help articles instead. */
export async function askAi(system: string, turns: Turn[]): Promise<string | null> {
  lastAiStatus = "no-binding";
  try {
    const ai = (getCloudflareContext().env as { AI?: AiBinding }).AI;
    if (!ai) return null;
    const deadline = Date.now() + 14000;
    for (const model of CHAT_MODELS) {
      const left = deadline - Date.now();
      if (left < 1500) { lastAiStatus = "timeout"; return null; }
      try {
        const run = ai.run(model, { messages: [{ role: "system", content: system }, ...turns], max_tokens: 320, temperature: 0.2 });
        const out = await Promise.race([run, new Promise<null>((r) => setTimeout(() => r(null), left))]);
        const text = out && typeof out === "object" ? (out as { response?: unknown }).response : null;
        if (typeof text === "string" && text.trim()) { lastAiStatus = `ok ${model}`; return text.trim(); }
        lastAiStatus = out ? "empty" : "timeout";
      } catch (e) { lastAiStatus = `error: ${e instanceof Error ? e.message.slice(0, 100).replace(/[^\w .:-]/g, " ") : "unknown"}`; }
    }
    return null;
  } catch { return null; }
}
