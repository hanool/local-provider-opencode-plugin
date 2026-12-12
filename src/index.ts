import { Model, Plugin, Provider } from "@opencode/plugin"
import {
  INPUT_MODALITIES,
  LIMITS,
  MODEL_ID,
  MODEL_NAME,
  OPENCODE_VARIANTS,
  PROVIDER_ID,
} from "./strata.ts"

const PROVIDER = Provider.ID.make(PROVIDER_ID)
const MODEL = Model.ID.make(MODEL_ID)

const MODELS: Model.Info[] = [
  {
    ...Model.Info.default(PROVIDER, MODEL),
    name: MODEL_NAME,
    capabilities: {
      tools: true,
      input: [...INPUT_MODALITIES],
      output: ["text"],
    },
    // Reasoning controls as model variants (strata/q38fn#low, #none, ...).
    variants: OPENCODE_VARIANTS.map((variant) => ({
      id: Model.VariantID.make(variant),
      settings: { reasoningEffort: variant },
    })),
    limit: {
      context: LIMITS.context,
      input: LIMITS.input,
      output: LIMITS.output,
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
          ...Provider.Info.empty(PROVIDER),
          name: PROVIDER_ID,
          activation: "enabled",
          package: "@opencode/ai/providers/openai-compatible",
          settings: { baseURL, apiKey },
        },
        models: MODELS,
      })
    })

    await ctx.model.transform((editor) => {
      editor.default.set(PROVIDER, MODEL)
    })
  },
})
