// Generates the pi models.json entry for the strata provider.
//
// Usage:
//   node scripts/pi-models.ts              print the models.json document
//   node scripts/pi-models.ts --write      merge into the agent models.json
//
// Endpoint credentials come from --base-url / --api-key or the
// STRATA_BASE_URL / STRATA_API_KEY environment variables. Missing values are
// written as empty strings so they can be filled in the file afterwards.
//
// --write targets $PI_CODING_AGENT_DIR/models.json when set, else
// ~/.pi/agent/models.json, else the --file path. An existing file is kept and
// only providers.strata is replaced; other providers and keys survive.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import {
  INPUT_MODALITIES,
  LIMITS,
  MODEL_ID,
  MODEL_NAME,
  PI_THINKING_LEVEL_MAP,
  PROVIDER_ID,
} from "../src/strata.ts"

const SCHEMA = "https://pi.dev/schemas/models.schema.json"

function main() {
  const args = process.argv.slice(2)
  const write = args.includes("--write")
  const apiKeyEnv = args.includes("--api-key-env")

  function flag(name: string): string | undefined {
    const inline = args.find((a) => a.startsWith(`--${name}=`))
    if (inline) return inline.slice(`--${name}=`.length)
    const i = args.indexOf(`--${name}`)
    return i >= 0 ? args[i + 1] : undefined
  }

  const file = flag("file")
  const baseUrl = flag("base-url") ?? process.env.STRATA_BASE_URL ?? ""
  const apiKey = apiKeyEnv
    ? "$STRATA_API_KEY"
    : (flag("api-key") ?? process.env.STRATA_API_KEY ?? "")

  const provider = {
    baseUrl,
    api: "openai-completions",
    apiKey,
    models: [
      {
        id: MODEL_ID,
        name: MODEL_NAME,
        reasoning: true,
        input: [...INPUT_MODALITIES],
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
        contextWindow: LIMITS.context,
        maxTokens: LIMITS.output,
        thinkingLevelMap: { ...PI_THINKING_LEVEL_MAP },
      },
    ],
  }

  if (!write) {
    console.log(JSON.stringify({ $schema: SCHEMA, providers: { [PROVIDER_ID]: provider } }, null, 2))
    return
  }

  const agentDir = process.env.PI_CODING_AGENT_DIR ?? join(homedir(), ".pi", "agent")
  const target = file ?? join(agentDir, "models.json")

  let doc: Record<string, unknown> = {}
  try {
    doc = JSON.parse(readFileSync(target, "utf8")) as Record<string, unknown>
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      throw new Error(`cannot parse ${target}: ${(err as Error).message} (refusing to overwrite)`)
    }
  }

  if (typeof doc.$schema !== "string") doc = { $schema: SCHEMA, ...doc }
  const providers = (doc.providers ?? {}) as Record<string, unknown>
  const existed = PROVIDER_ID in providers
  providers[PROVIDER_ID] = provider
  doc.providers = providers

  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, JSON.stringify(doc, null, 2) + "\n")

  const missing: string[] = []
  if (!baseUrl) missing.push("baseUrl")
  if (!apiKey) missing.push("apiKey")
  console.log(
    `${existed ? "Replaced" : "Added"} providers.${PROVIDER_ID} in ${target}` +
      (missing.length ? ` — fill in the empty ${missing.join(" and ")} before selecting the model` : ""),
  )
}

main()