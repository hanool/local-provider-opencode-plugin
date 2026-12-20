// Generates the pi models.json entries for the local providers.
//
// Usage:
//   node scripts/pi-models.ts              print the models.json document
//   node scripts/pi-models.ts --write      merge into the agent models.json
//
// Endpoint credentials come from --base-url / --api-key or each provider's own
// environment variables (STRATA_BASE_URL / STRATA_API_KEY,
// BASALT_BASE_URL / BASALT_API_KEY). --base-url / --api-key apply to every
// provider, which suits a device that points both at one endpoint. Missing
// values are written as empty strings so they can be filled in afterwards.
//
// --write targets $PI_CODING_AGENT_DIR/models.json when set, else
// ~/.pi/agent/models.json, else the --file path. An existing file is kept and
// only these providers are replaced; other providers and keys survive.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { PROVIDERS, type ProviderSpec } from "../src/providers.ts";

const SCHEMA = "https://pi.dev/schemas/models.schema.json";

function main() {
  const args = process.argv.slice(2);
  const write = args.includes("--write");
  const apiKeyEnv = args.includes("--api-key-env");

  function flag(name: string): string | undefined {
    const inline = args.find((a) => a.startsWith(`--${name}=`));
    if (inline) return inline.slice(`--${name}=`.length);
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  }

  const file = flag("file");
  const sharedBaseUrl = flag("base-url");
  const sharedApiKey = flag("api-key");

  function providerOf(spec: ProviderSpec) {
    const baseUrl = sharedBaseUrl ?? process.env[spec.baseUrlEnv] ?? "";
    const apiKey = apiKeyEnv
      ? `$${spec.apiKeyEnv}`
      : (sharedApiKey ?? process.env[spec.apiKeyEnv] ?? "");

    return {
      baseUrl,
      api: "openai-completions",
      apiKey,
      models: [
        {
          id: spec.modelId,
          name: spec.modelName,
          reasoning: true,
          input: [...spec.input],
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
          contextWindow: spec.limits.context,
          maxTokens: spec.limits.output,
          thinkingLevelMap: { ...spec.thinkingLevelMap },
        },
      ],
    };
  }

  const providers = Object.fromEntries(PROVIDERS.map((spec) => [spec.id, providerOf(spec)]));

  if (!write) {
    console.log(JSON.stringify({ $schema: SCHEMA, providers }, null, 2));
    return;
  }

  const agentDir = process.env.PI_CODING_AGENT_DIR ?? join(homedir(), ".pi", "agent");
  const target = file ?? join(agentDir, "models.json");

  let doc: Record<string, unknown> = {};
  try {
    doc = JSON.parse(readFileSync(target, "utf8")) as Record<string, unknown>;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      throw new Error(`cannot parse ${target}: ${(err as Error).message} (refusing to overwrite)`);
    }
  }

  if (typeof doc.$schema !== "string") doc = { $schema: SCHEMA, ...doc };
  const existing = (doc.providers ?? {}) as Record<string, unknown>;
  for (const spec of PROVIDERS) {
    if (spec.id in existing) console.log(`Replaced providers.${spec.id}`);
    else console.log(`Added providers.${spec.id}`);
  }
  doc.providers = { ...existing, ...providers };

  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(doc, null, 2) + "\n");

  for (const spec of PROVIDERS) {
    const { baseUrl, apiKey } = providers[spec.id] as { baseUrl: string; apiKey: string };
    const missing: string[] = [];
    if (!baseUrl) missing.push("baseUrl");
    if (!apiKey) missing.push("apiKey");
    if (missing.length) {
      console.log(
        `providers.${spec.id}: fill in the empty ${missing.join(" and ")} before selecting ${spec.id}/${spec.modelId}`,
      );
    }
  }
}

main();
