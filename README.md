# hanool-local-llm-plugin

OpenCode v2 plugin that registers my personal `strata` local LLM provider
(OpenAI-compatible endpoint) and its model, so no device needs a `providers`
block in `opencode.json(c)`. It also sets `strata/qwen3.8-flash-next` as the
default model, so the `model` line is optional in each device's config.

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
- Model `qwen3.8-flash-next` (display name `q38fn`), 262144 context,
  tools + image input
- Reasoning as variants: `strata/qwen3.8-flash-next#low` / `#medium` / `#high` / `#none`
- Default model: `strata/qwen3.8-flash-next`

## Why the model ID is the family base

Since [Strata #6621](https://github.com/Niko1221/Strata/issues/6621) the
server refuses requests whose `model` field looks like a Strata catalog ID
(`qwen3.8-flash-next-*`, `hy4-flash-*`, …) but is not the loaded model, with:

```
Error: The model '…' is not loaded; currently serving '…'
```

Earlier versions ignored the `model` field entirely, which is why a
quant-specific ID used to work. The loaded model's family base
(`qwen3.8-flash-next`, no quant suffix) is still accepted whatever quant is
served — iq2_xs, iq4_xs, unsloth builds, on any device — so the plugin
registers that instead of a quant-specific ID.

Note: with the server started as `--strict-model`, even the family base is
refused; then the model config needs the exact loaded name or an `aliases`
entry on the server side (a per-device choice, not something the plugin can
cover).

## After the plugin is verified

Remove from each device's global `opencode.json(c)`:

- the `providers.strata` block (the plugin now provides it; keeping both
  registers the same provider twice)
- optionally the `"model": "strata/qwen3.8-flash-next"` line (the plugin sets it;
  a local `model` entry still overrides it)

`compaction` and other settings stay in config — the plugin does not set them.

## Updating a device after changing this repo

```sh
opencode plugin check     # see if installed plugins are outdated
opencode plugin update    # pull the latest unpinned package/git plugins
```

An unpinned git reference is checked for updates at server startup but never
auto-applied; pin with `#<commit>` if reproducibility matters.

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
