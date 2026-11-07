// THE BRAIN SWITCH. Every AI call in the app goes through generateJSON().
// AI_PROVIDER=gemini (free) today; "claude" after upgrading.
// Agents never talk to Gemini or Claude directly, so switching is one setting.
import { GoogleGenAI } from "@google/genai";

export type Part = { text: string } | { image: { mimeType: string; base64: string } };

export type JSONRequest = {
  system: string;
  parts: Part[];
  schema: Record<string, unknown>; // JSON Schema the answer must follow
  models?: string[]; // first = preferred, rest = fallbacks
};

export class AIError extends Error {}

const DEFAULT_GEMINI_MODELS = (process.env.GEMINI_MODELS ?? "gemini-3.5-flash-lite,gemini-3.8-flash")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function generateJSON<T>(req: JSONRequest): Promise<{ data: T; model: string }> {
  const provider = process.env.AI_PROVIDER ?? "gemini";
  if (provider === "gemini") return geminiJSON<T>(req);
  if (provider === "claude")
    throw new AIError("Claude brain not set up yet. Add ANTHROPIC_API_KEY and build src/lib/ai/claude.ts.");
  throw new AIError(`Unknown AI_PROVIDER "${provider}"`);
}

async function geminiJSON<T>(req: JSONRequest): Promise<{ data: T; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AIError("GEMINI_API_KEY is missing in .env.local");
  const ai = new GoogleGenAI({ apiKey });
  const contents = [
    {
      role: "user",
      parts: req.parts.map((p) =>
        "text" in p ? { text: p.text } : { inlineData: { mimeType: p.image.mimeType, data: p.image.base64 } },
      ),
    },
  ];

  let lastErr: unknown;
  for (const model of req.models ?? DEFAULT_GEMINI_MODELS) {
    // Free tier gets busy (503) or hits rate limits (429): wait and retry, then try the next model.
    for (const wait of [0, 1500, 4000]) {
      if (wait) await sleep(wait);
      try {
        const res = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: req.system,
            responseMimeType: "application/json",
            responseJsonSchema: req.schema,
            temperature: 0.2,
          },
        });
        const text = res.text;
        if (!text) throw new AIError("Empty answer");
        return { data: JSON.parse(text) as T, model };
      } catch (e) {
        lastErr = e;
        const status = (e as { status?: number }).status;
        const retryable = status === 429 || status === 500 || status === 503 || e instanceof SyntaxError;
        if (!retryable) break; // e.g. 400/403: retrying won't help, move to next model
      }
    }
  }
  throw new AIError(lastErr instanceof Error ? lastErr.message : "AI request failed");
}
