import { Model, Plugin, Provider } from "@opencode/plugin"
import { DEFAULT_PROVIDER_ID, PROVIDERS, type ProviderSpec } from "./providers.ts"

function modelOf(spec: ProviderSpec): Model.Info {
  const provider = Provider.ID.make(spec.id)
  const model = Model.ID.make(spec.modelId)

  return {
    ...Model.Info.default(provider, model),
    name: spec.modelName,
    capabilities: {
      tools: true,
      input: [...spec.input],
      output: ["text"],
    },
    // Reasoning controls as model variants (strata/q38fn#low, #none, ...).
    variants: spec.openCodeVariants.map((variant) => ({
      id: Model.VariantID.make(variant),
      settings: { reasoningEffort: variant },
    })),
    limit: {
      context: spec.limits.context,
      input: spec.limits.input,
      output: spec.limits.output,
    },
  }
}

export default Plugin.define({
  id: "hanool.strata",
  async setup(ctx) {
    const options = ctx.options as Record<string, unknown>

    // Per-provider options: { strata: { baseURL, apiKey }, basalt: { ... } }.
    // The flat baseURL/apiKey of the single-provider version still apply to
    // strata, so a device config written before basalt existed keeps working.
    const credentials = (id: string) => {
      const own = options[id] as Record<string, unknown> | undefined
      const flat = id === DEFAULT_PROVIDER_ID
      return {
        baseURL: String(own?.baseURL ?? (flat ? options.baseURL : "") ?? ""),
        apiKey: String(own?.apiKey ?? (flat ? options.apiKey : "") ?? ""),
      }
    }

    await ctx.provider.transform((editor) => {
      for (const spec of PROVIDERS) {
        const { baseURL, apiKey } = credentials(spec.id)
        editor.add({
          info: {
            ...Provider.Info.empty(Provider.ID.make(spec.id)),
            name: spec.id,
            activation: "enabled",
            package: "@opencode/ai/providers/openai-compatible",
            settings: { baseURL, apiKey },
          },
          models: [modelOf(spec)],
        })
      }
    })

    await ctx.model.transform((editor) => {
      const spec = PROVIDERS.find((p) => p.id === DEFAULT_PROVIDER_ID) ?? PROVIDERS[0]
      editor.default.set(spec.id, spec.modelId)
    })
  },
})