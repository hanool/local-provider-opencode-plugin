import { Model, Plugin, Provider } from "@opencode/plugin"

const PROVIDER_ID = Provider.ID.make("strata")
// Not a Strata catalog name (qwen3.8-flash-next-*, hy4-flash-*, ...): since Strata
// #6621 the 0.2.20 server rejects catalog-shaped IDs that differ from the loaded
// model, and the family-base allowance is main-only so far (b094018, unreleased).
// A neutral name passes every version (old ones ignore the model field, new ones
// pass non-catalog names) unless the server runs with --strict-model.
// Once a release with b094018 is deployed, tag `family-base-id` (adc6f91) shows
// how to go back to the catalog base name `qwen3.8-flash-next`.
const MODEL_ID = Model.ID.make("q38fn")

const MODELS: Model.Info[] = [
  {
    ...Model.Info.default(PROVIDER_ID, MODEL_ID),
    name: "q38fn",
    capabilities: {
      tools: true,
      input: ["text", "image"],
      output: ["text"],
    },
    // Reasoning controls as model variants (strata/q38fn#low, #none, ...).
    variants: [
      { id: Model.VariantID.make("low"), settings: { reasoningEffort: "low" } },
      { id: Model.VariantID.make("medium"), settings: { reasoningEffort: "medium" } },
      { id: Model.VariantID.make("high"), settings: { reasoningEffort: "high" } },
      { id: Model.VariantID.make("none"), settings: { reasoningEffort: "none" } },
    ],
    limit: {
      context: 262144,
      input: 229376,
      output: 32768,
    },
  },
]

export default Plugin.define({
  id: "hanool.strata",
  async setup(ctx) {
    const baseURL = String(ctx.options.baseURL ?? "")
    const apiKey = String(ctx.options.apiKey ?? "")

    await ctx.provider.transform((editor) => {
      editor.add({
        info: {
          ...Provider.Info.empty(PROVIDER_ID),
          name: "strata",
          activation: "enabled",
          package: "@opencode/ai/providers/openai-compatible",
          settings: { baseURL, apiKey },
        },
        models: MODELS,
      })
    })

    await ctx.model.transform((editor) => {
      editor.default.set(PROVIDER_ID, MODEL_ID)
    })
  },
})
