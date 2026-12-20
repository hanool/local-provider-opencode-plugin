# hanool-local-llm-plugin

OpenCode v2 plugin that registers my personal local LLM providers
(OpenAI-compatible endpoints) and their models, so no device needs a
`providers` block in `opencode.json(c)`. It also sets `strata/q38fn` as the
default model, so the `model` line is optional in each device's config.

The same providers and models are exposed to the [pi coding
agent](https://pi.dev/) through a generated `models.json` entry — see
[Pi coding agent](#pi-coding-agent) below.

| Provider | Server                                                      | Model id | Context |
| -------- | ----------------------------------------------------------- | -------- | ------- |
| `strata` | [Strata](https://github.com/Niko1221/Strata)                | `q38fn`  | 262144  |
| `basalt` | [Basalt](https://github.com/jesdga95/basalt), a Strata fork | `q4a3b`  | 262144  |

Both take text and images and expose reasoning as variants. Adding another
provider means appending a spec to `src/providers.ts`; neither adapter needs a
change.

## Per-device setup (one time)

Add this to the global config `~/.config/opencode/opencode.jsonc`
(replace the `options` values with that device's endpoint and key):

```jsonc
"plugins": [
  {
    "package": "github:hanool/local-provider-opencode-plugin",
    "options": {
      "strata": { "baseURL": "https://strata-endpoint/v1", "apiKey": "..." },
      "basalt": { "baseURL": "https://basalt-endpoint/v1", "apiKey": "..." }
    }
  }
]
```

A provider block may be omitted when that provider is not used on the device.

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

- No defaults are committed: without a provider's `options`, its requests fail
  at request time (e.g. `Invalid URL`).
- The flat `baseURL` / `apiKey` of the single-provider version still apply to
  `strata` when its own block is absent, so an old device config keeps working.
- The variants send `reasoningEffort` as request settings. Strata
  (`strata launch`) accepts `low` / `medium` / `high` / `none`; note that on
  Strata `high` maps to the template's `xhigh`, which is also the model's
  default — so `#high` and no variant behave the same. Basalt's Qwen4 pack
  takes `xhigh` / `high` / `low` / `off`, with `medium` running as `high`.
- If an endpoint wants raw body fields instead, change the variant entries in
  `src/index.ts` to use `body`, e.g. `{ id: ..., body: { reasoning_effort: "high" } }`.

## What it registers

- Providers `strata` and `basalt` — `@opencode/ai/providers/openai-compatible`
- Models and display names `strata/q38fn` and `basalt/q4a3b`, 262144 context,
  tools + image input
- Reasoning as variants: `<provider>/<model>#low` / `#medium` / `#high` / `#none`
- Default model: `strata/q38fn` (`DEFAULT_PROVIDER_ID` in `src/providers.ts`)

## Why the model IDs are not catalog names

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

Basalt is more lenient: with one model configured it serves any name
(`serve/handler.py`, #456), and with several it routes a request on the served
name or the model file's basename. `basalt/q4a3b` is neutral for the same
reason as Strata's — it needs no `--alias` on the server. The pack in use is
`nokeepai/Qwen4-35B-A3B-Unbound-Basalt`, whose catalog id `Qwen4-35B-A3B`
would only route if the server were started with that alias.

## After the plugin is verified

Remove from each device's global `opencode.json(c)`:

- the `providers.strata` and `providers.basalt` blocks (the plugin now provides
  them; keeping both registers the same provider twice)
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
entries pi reads natively. Both adapters share their metadata in
`src/providers.ts`.

Generate and install (the generator is TypeScript; needs Node >= 23.6):

```sh
STRATA_BASE_URL=https://strata-endpoint/v1 STRATA_API_KEY=... \
BASALT_BASE_URL=https://basalt-endpoint/v1 BASALT_API_KEY=... \
npm run pi:models -- --write
```

- `--write` merges both providers into `~/.pi/agent/models.json`
  (or `$PI_CODING_AGENT_DIR/models.json` when set, or `--file <path>`),
  creating the file if needed. An existing file is kept; only `providers.strata`
  and `providers.basalt` are replaced and other providers survive.
- Without `--write` the full document is printed to stdout for manual
  copying under an existing file's `providers`.
- Without the env vars or flags a provider is written with empty
  `baseUrl` / `apiKey` strings; fill them in the file before selecting
  its model. `--base-url` / `--api-key` set both providers at once, for a
  device that points them at one endpoint.
- `--api-key-env` writes `$STRATA_API_KEY` / `$BASALT_API_KEY` (pi's env
  interpolation) instead of the literal keys.

Then in pi: open `/model` — it reloads `models.json` on open, no restart —
and pick `strata/q38fn` or `basalt/q4a3b`. `/thinking` maps pi's levels onto
the server's `reasoning_effort` values via the generated `thinkingLevelMap`.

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
  "options": {
    "strata": { "baseURL": "...", "apiKey": "..." },
    "basalt": { "baseURL": "...", "apiKey": "..." },
  },
}
```
