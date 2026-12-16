// Gemini provider client (Google AI Studio / Gemini API).
// Used by AI-operations endpoints that generate content on demand.
// Configure with GEMINI_API_KEY; optionally override the model
// with GEMINI_MODEL (defaults to gemini-2.5-flash).

const GEMINI_API_BASE =
  "https://generativelanguage.googleapis.com/v1beta";

const DEFAULT_MODEL = "gemini-2.5-flash";
const REQUEST_TIMEOUT_MS = 30_000;

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL ?? DEFAULT_MODEL;
}

interface GeminiGenerateContentResponse {
  candidates?: {
    content?: { parts?: { text?: string }[] };
  }[];
}

/**
 * Single-turn text generation. Throws on missing key, HTTP
 * errors, empty candidates, or empty text.
 */
export async function generateGeminiText(
  prompt: string,
  context = "",
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const model = geminiModel();
  const url =
    `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}` +
    `:generateContent?key=${encodeURIComponent(apiKey)}`;

  const fullPrompt = context
    ? `You are the analytics engine for a football club's operations ` +
      `platform. Answer using the club context below where relevant. ` +
      `The context contains operational aggregates only - never ` +
      `invent medical, welfare or personal details, and never claim ` +
      `access to data that is not shown.\n\n` +
      `CLUB CONTEXT:\n${context}\n\nQUESTION: ${prompt}`
    : prompt;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: fullPrompt }] }],
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Gemini request failed (${res.status}): ${detail.slice(0, 300)}`,
    );
  }

  const data =
    (await res.json()) as GeminiGenerateContentResponse;
  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned no content");
  }
  return text;
}
