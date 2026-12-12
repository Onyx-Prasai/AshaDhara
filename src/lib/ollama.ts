/**
 * src/lib/ollama.ts
 * Server-side helper for calling Ollama with the project's fixed settings.
 *
 * Settings (from master spec):
 *   format  : "json"
 *   think   : false
 *   temperature: 0.3
 *   num_ctx : 4096
 */

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "gemma4:e4b";

/** Shape returned by every /api/generate call we care about */
interface OllamaResponse {
  model: string;
  created_at: string;
  response: string;      // JSON string when format="json"
  done: boolean;
  total_duration?: number;
  eval_count?: number;
}

/**
 * Send a system + user prompt to Ollama and return the parsed JSON payload.
 *
 * @param system - System/instruction prompt (the AI safety rules always go here)
 * @param user   - The user-facing prompt (lesson text + task)
 * @returns      Parsed JSON object from the model, plus elapsed seconds
 * @throws       Throws if Ollama is unreachable or returns non-JSON
 */
export async function askJSON<T = Record<string, unknown>>(
  system: string,
  user: string
): Promise<{ data: T; seconds: number }> {
  const startMs = Date.now();

  const body = {
    model: OLLAMA_MODEL,
    system,
    prompt: user,
    format: "json",
    stream: false,
    options: {
      temperature: 0.3,
      num_ctx: 4096,
    },
    think: false,
  };

  let res: Response;
  try {
    res = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      // Ollama on CPU/local GPUs can take 60–150s for large JSON payloads; 180s timeout
      signal: AbortSignal.timeout(180_000),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unknown network error";
    throw new Error(
      `[Ollama] Could not reach ${OLLAMA_URL}/api/generate — ${message}. ` +
        "Make sure Ollama is running (ollama serve)."
    );
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "(no body)");
    throw new Error(
      `[Ollama] HTTP ${res.status} from generate endpoint: ${text}`
    );
  }

  const raw: OllamaResponse = await res.json();
  const seconds = (Date.now() - startMs) / 1000;

  let data: T;
  try {
    data = JSON.parse(raw.response) as T;
  } catch {
    throw new Error(
      `[Ollama] Model did not return valid JSON. Raw response:\n${raw.response}`
    );
  }

  return { data, seconds };
}

/**
 * The AI safety rules injected into every system prompt across the app.
 * Import and prepend this to any system prompt you build.
 */
export const AI_SAFETY_RULES = `
You are a helpful educational assistant for teachers working with diverse learners.
Follow these rules absolutely:
1. Use ONLY the lesson text provided by the teacher. Never add outside facts.
2. Never diagnose a disability. Never use labels such as slow, weak, stupid, or similar.
3. All output is a draft for the teacher to review and edit before students see it.
4. Use kind, encouraging, age-appropriate wording at all times.
5. If the lesson text does not contain enough information to complete a task, say so clearly and do not invent content.
`.trim();
