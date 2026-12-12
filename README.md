# hanool-local-llm-plugin

OpenCode v2 plugin that registers my personal `strata` local LLM provider
(OpenAI-compatible endpoint) and its model, so no device needs a `providers`
block in `opencode.json(c)`. It also sets `strata/q38fn` as the default
model, so the `model` line is optional in each device's config.

The same provider and model are exposed to the [pi coding
agent](https://pi.dev/) through a generated `models.json` entry — see
[Pi coding agent](#pi-coding-agent) below.

## Per-device setup (one time)

Add this to the global config `~/.config/opencode/opencode.jsonc`
(replace the `options` values with that device's endpoint and key):

```jsonc
"plugins": [
  {
    "package": "github:hanool/local-provider-opencode-plugin",
    "options": { "baseURL": "https://your-endpoint/v1", "apiKey": "..." }
  }
]
```

The server installs the plugin on startup, and config saves reload plugins
automatically. If the provider does not appear, run `/reload` in the TUI or
`opencode service restart`.

If a direct git reference in `plugins` is not accepted, install it through the
CLI instead and keep the same entry (options attach to the installed plugin):

```sh
opencode plugin add github:hanool/local-provider-opencode-plugin
```

Note: editing `opencode.json(c)` reloads plugins and can disrupt running
sessions — make config edits when no critical session is active.

## Options (baseURL / apiKey)

- No defaults are committed: without `options`, requests fail at request time
  (e.g. `Invalid URL`).
- The variants send `reasoningEffort` as request settings. Strata
  (`strata launch`) accepts `low` / `medium` / `high` / `none`; note that on
  Strata `high` maps to the template's `xhigh`, which is also the model's
  default — so `#high` and no variant behave the same.
- If an endpoint wants raw body fields instead, change the variant entries in
  `src/index.ts` to use `body`, e.g. `{ id: ..., body: { reasoning_effort: "high" } }`.

## What it registers

- Provider `strata` — `@opencode/ai/providers/openai-compatible`
- Model and display name `q38fn`, 262144 context, tools + image input
- Reasoning as variants: `strata/q38fn#low` / `#medium` / `#high` / `#none`
- Default model: `strata/q38fn`

## Why the model ID is not a Strata catalog name

Since [Strata #6621](https://github.com/Niko1221/Strata/issues/6621) the
server refuses requests whose `model` field looks like a Strata catalog ID
(`qwen3.8-flash-next*`, `hy4-flash-*`, …) but is not the loaded model, with:

```
Error: The model '…' is not loaded; currently serving '…'
```

Earlier versions ignored the `model` field entirely, which is why a
quant-specific ID used to work. Strata 0.2.20 refuses every catalog-shaped
ID, the family base `qwen3.8-flash-next` included; the family-base
allowance is on main only (b094018) and no release carries it yet. Only a
neutral name — one that does not start with a catalog prefix, like the
`strata` id in Strata's own config example — passes on every version:
old servers ignore it, 0.2.20 lets non-catalog names through, and future
fixes will too. So the plugin registers `q38fn`.

Once a release with b094018 is deployed, the ID can go back to the catalog
base `qwen3.8-flash-next`; commit `adc6f91` (tag `family-base-id`) keeps
that state as reference.

Note: with the server started as `--strict-model`, every unrecognized name
is refused, neutral ones too; then the model config needs the exact loaded
name or an `aliases` entry on the server side (a per-device choice, not
something the plugin can cover).

## After the plugin is verified

Remove from each device's global `opencode.json(c)`:

- the `providers.strata` block (the plugin now provides it; keeping both
  registers the same provider twice)
- optionally the `"model": "strata/q38fn"` line (the plugin sets it;
  a local `model` entry still overrides it)

`compaction` and other settings stay in config — the plugin does not set them.

## Updating a device after changing this repo

```sh
opencode plugin check     # see if installed plugins are outdated
opencode plugin update    # pull the latest unpinned package/git plugins
```

An unpinned git reference is checked for updates at server startup but never
auto-applied; pin with `#<commit>` if reproducibility matters.

## Pi coding agent

Pi has no per-extension options and no plugin install for plain provider
config, so instead of an extension this repo generates the `models.json`
entry pi reads natively. Both adapters share their metadata in
`src/strata.ts`.

Generate and install (the generator is TypeScript; needs Node >= 23.6):

```sh
STRATA_BASE_URL=https://your-endpoint/v1 STRATA_API_KEY=... npm run pi:models -- --write
```

- `--write` merges the `strata` provider into `~/.pi/agent/models.json`
  (or `$PI_CODING_AGENT_DIR/models.json` when set, or `--file <path>`),
  creating the file if needed. An existing file is kept; only
  `providers.strata` is replaced and other providers survive.
- Without `--write` the full document is printed to stdout for manual
  copying under an existing file's `providers`.
- Without the env vars or flags the entry is written with empty
  `baseUrl` / `apiKey` strings; fill them in the file before selecting
  the model.
- `--api-key-env` writes `$STRATA_API_KEY` (pi's env interpolation)
  instead of the literal key.

Then in pi: open `/model` — it reloads `models.json` on open, no restart —
and pick `strata/q38fn`. `/thinking` maps pi's levels onto Strata's
`reasoning_effort` values via the generated `thinkingLevelMap`.

To make it the default model for new sessions, add to
`~/.pi/agent/settings.json`:

```json
{ "defaultModel": "strata/q38fn" }
```

## Local development

```sh
npm install
npm run typecheck
```

Test a checkout before pushing by pointing `"package"` at its path:

```jsonc
{
  "package": "file:///home/hy-imu/dev/hanool/local-llm-opencode-plugin",
  "options": { "baseURL": "...", "apiKey": "..." }
}
```
