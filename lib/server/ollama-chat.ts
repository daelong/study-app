import type { z } from "zod";

export type Options = { key: string; signal: AbortSignal };

// Validate free-form cloud replies. Never retry a potentially billable call.
export async function askOllama<T>(
  schema: z.ZodType<T>,
  system: string,
  payload: object,
  { key, signal }: Options,
  temperature: number,
  maxTokens: number,
) {
  signal.throwIfAborted();
  const response = await fetch("https://ollama.com/api/chat", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OLLAMA_MODEL?.trim() || "gemma4:31b",
      stream: false,
      think: false,
      options: { num_predict: maxTokens, temperature },
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify(payload) },
      ],
    }),
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (!response.ok) return { error: "provider" } as const;
  const content = (await response.json().catch(() => null))?.message?.content;
  if (typeof content === "string") {
    try {
      const raw = content.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "");
      const parsed = schema.safeParse(JSON.parse(raw));
      if (parsed.success) return { data: parsed.data };
    } catch {
      // A truncated or non-JSON response is not usable.
    }
  }
  return { error: "invalid_response" } as const;
}
