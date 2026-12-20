// Shared provider/model metadata for every local LLM provider this package
// registers.
//
// Used by the OpenCode plugin (src/index.ts) and the pi models.json generator
// (scripts/pi-models.ts) so both adapters register the same providers and
// models. Add a provider by appending a spec here; neither adapter needs a
// change.

export type Modality = "text" | "image";

export interface ProviderSpec {
  /** The provider id: `strata`, `basalt`, ... — the name both agents show. */
  id: string;
  /** The model id under that provider. Neutral, not a catalog name (see below). */
  modelId: string;
  /** The display name in the model picker. */
  modelName: string;
  limits: { context: number; input: number; output: number };
  input: readonly Modality[];
  /** pi /thinking levels -> the request's `reasoning_effort` values. */
  thinkingLevelMap: Record<string, string>;
  /** OpenCode reasoning variants: `<provider>/<model>#<variant>`. */
  openCodeVariants: readonly string[];
  /** Environment variables the pi generator reads the endpoint from. */
  baseUrlEnv: string;
  apiKeyEnv: string;
}

// pi /thinking levels -> request values. Both servers read the snake_case
// `reasoning_effort` field of a chat-completions body and accept
// none/low/medium/high/xhigh/max there (minimal counts as off); an unknown
// value is a 400. See the EFFORT map in each server's serve/frontend.py.
const THINKING_LEVEL_MAP = {
  off: "none",
  minimal: "none",
  low: "low",
  medium: "medium",
  high: "high",
  xhigh: "xhigh",
  max: "max",
};

// Strata's Qwen3.8-Flash-Next pack and Basalt's Qwen4-35B-A3B pack both run at
// the context the server was started with; these are the numbers the devices
// run today. Basalt's pack has a native context of 1048576, so raising
// `--max-context` on the server means raising `context`/`input` here too.
const LIMITS = { context: 262144, input: 229376, output: 32768 };

export const STRATA: ProviderSpec = {
  id: "strata",
  // Not a Strata catalog name (qwen3.8-flash-next-*, hy4-flash-*, ...): since
  // Strata #6621 the 0.2.20 server rejects catalog-shaped IDs that differ from
  // the loaded model, and the family-base allowance is main-only so far
  // (b094018, unreleased). A neutral name passes every version (old ones
  // ignore the model field, new ones pass non-catalog names) unless the server
  // runs with --strict-model. Once a release with b094018 is deployed, tag
  // `family-base-id` (adc6f91) shows how to go back to `qwen3.8-flash-next`.
  modelId: "q38fn",
  modelName: "q38fn",
  limits: LIMITS,
  input: ["text", "image"],
  thinkingLevelMap: THINKING_LEVEL_MAP,
  openCodeVariants: ["low", "medium", "high", "none"],
  baseUrlEnv: "STRATA_BASE_URL",
  apiKeyEnv: "STRATA_API_KEY",
};

export const BASALT: ProviderSpec = {
  id: "basalt",
  // A neutral name again, though Basalt is more lenient than Strata: with one
  // model configured it serves any name (serve/handler.py, #456), and with
  // several it routes on the served name or the model file's basename. The
  // pack here is nokeepai/Qwen4-35B-A3B-Unbound-Basalt, whose catalog id
  // Qwen4-35B-A3B would only route if the server were started with that alias;
  // a neutral id needs no server-side configuration either way.
  modelId: "q4a3b",
  modelName: "q4a3b",
  limits: LIMITS,
  input: ["text", "image"],
  thinkingLevelMap: THINKING_LEVEL_MAP,
  // The Qwen4 dialect takes xhigh, high, low and off; the frontend maps
  // medium onto high and xhigh/max onto xhigh, so every level here is accepted.
  openCodeVariants: ["low", "medium", "high", "none"],
  baseUrlEnv: "BASALT_BASE_URL",
  apiKeyEnv: "BASALT_API_KEY",
};

export const PROVIDERS: readonly ProviderSpec[] = [STRATA, BASALT];

// Which provider sets the default model in OpenCode. pi's default is a
// settings.json choice per device, not something this package sets.
export const DEFAULT_PROVIDER_ID = STRATA.id;
