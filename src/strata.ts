// Shared strata provider/model metadata.
//
// Used by the OpenCode plugin (src/index.ts) and the pi models.json generator
// (scripts/pi-models.ts) so both adapters register the same provider and model.

export const PROVIDER_ID = "strata"

// Not a Strata catalog name (qwen3.8-flash-next-*, hy4-flash-*, ...): since Strata
// #6621 the 0.2.20 server rejects catalog-shaped IDs that differ from the loaded
// model, and the family-base allowance is main-only so far (b094018, unreleased).
// A neutral name passes every version (old ones ignore the model field, new ones
// pass non-catalog names) unless the server runs with --strict-model.
// Once a release with b094018 is deployed, tag `family-base-id` (adc6f91) shows
// how to go back to the catalog base name `qwen3.8-flash-next`.
export const MODEL_ID = "q38fn"

export const MODEL_NAME = "q38fn"

export const LIMITS = {
  context: 262144,
  input: 229376,
  output: 32768,
}

export const INPUT_MODALITIES = ["text", "image"] as const

// pi /thinking levels -> Strata request values, for the models.json
// thinkingLevelMap. Strata's chat-completions handler reads the snake_case
// `reasoning_effort` field and accepts none/low/medium/high/xhigh/max there
// (minimal counts as off); unknown values are a 400. See the EFFORT map in
// Strata's terminal/serve/frontend.py.
export const PI_THINKING_LEVEL_MAP = {
  off: "none",
  minimal: "none",
  low: "low",
  medium: "medium",
  high: "high",
  xhigh: "xhigh",
  max: "max",
}

// OpenCode reasoning variants: strata/q38fn#low / #medium / #high / #none.
export const OPENCODE_VARIANTS = ["low", "medium", "high", "none"] as const