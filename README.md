<div align="center">
  <img src="docs/media/logo.svg" alt="" width="54">
  <h1>SkillBench</h1>
  <strong>Catch AI skill regressions before you merge.</strong>
  <p>Yesterday a crash was a <code>bug</code>. Today the agent calls it a <code>feature</code>.<br>SkillBench blocks the change even though the score is still <b>91/100</b>.</p>
</div>

```sh
npx --yes https://github.com/allyxzs/skillbench/releases/latest/download/skillbench.tgz tour
```

<p align="center">
  <a href="https://github.com/allyxzs/skillbench/releases/latest/download/skillbench-demo.html">Download the interactive demo</a> ·
  <a href="#quick-start">Install</a> ·
  <a href="#community">Contribute</a> ·
  <a href="https://github.com/allyxzs/skillbench/releases">Releases</a>
</p>

![Seven-second tour of a synthetic replay. Atlas changes the label from bug to feature and the regression gate fails.](docs/media/quickstart.gif)

## Quick start

The command above uses **Node.js 24+ and npm**. It downloads a prebuilt CLI, runs two synthetic benchmarks locally and writes the result to `.skillbench/tour/report.html`. No clone, account, API key or Docker setup is required. Alternatively, download the HTML demo above and open it in a browser without installing anything.

**Select “Inspect checks”** to see the response that changed. The first run passes at 94/100. The second clears the 90-point score threshold but fails one previously passing test. The tutorial exits successfully when it reproduces that exact failure. A regular `run` exits with code 1 for a failed gate.

### Keep the CLI

Install the latest prebuilt release in one command. To pin this version, replace `latest/download` with `download/v0.3.0`.

```sh
npm install -g https://github.com/allyxzs/skillbench/releases/latest/download/skillbench.tgz
```

### Start with an editable example

```sh
skillbench init my-suite --example json
skillbench run my-suite/suite.json
```

| Starter | What you can try | First edit |
| --- | --- | --- |
| [greeting](examples/greeting) | A single exact match, the default for `init` | Change the recorded greeting in `sample.json`. |
| [json](examples/json) | JSON, text, redaction and token checks | Lower the budget in `suite.json` to 50 tokens. |
| [triage](examples/triage) | Three synthetic models and eight scenarios | Use `atlas-candidate.json` in place of `atlas.json` for the Atlas target. |

Run `skillbench demo` for the original passing benchmark. Append `--lang pt-BR`, `pt-PT`, `es`, `fr`, `it` or `en` to a tour, demo or run command to choose the report language.

## Community

[Join the discussion](https://github.com/allyxzs/skillbench/issues/1) · [Report a bug or suggest a feature](https://github.com/allyxzs/skillbench/issues/new/choose) · [Contribution guide](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

What should a skill **never** get wrong? Share a tiny anonymized example in our [community thread](https://github.com/allyxzs/skillbench/issues/1). For a first contribution, try [writing a JSON walkthrough](https://github.com/allyxzs/skillbench/issues/2) or [improving keyboard and screen reader feedback](https://github.com/allyxzs/skillbench/issues/3).

We aim for a small release each week when changes are ready. [Release builds](https://github.com/allyxzs/skillbench/releases) include a ready-to-run CLI, a standalone HTML example and SHA-256 checksums. See the [release process](docs/releases.md).

## Explore the benchmark

[Write a suite](#write-a-suite) · [Compare models](#run-against-models) · [Catch a regression](#catch-a-regression) · [Scoring](#how-the-score-works) · [GitHub Actions](#github-actions)

<p>
  <a href="https://github.com/allyxzs/skillbench/actions/workflows/ci.yml"><img alt="SkillBench CI" src="https://github.com/allyxzs/skillbench/actions/workflows/ci.yml/badge.svg"></a>
  <img src="docs/media/replay.svg" alt="Synthetic replay baseline, 94 out of 100">
</p>

Atlas, Finch and Orbit are fictional targets. Their outputs, latencies and token counts come from synthetic fixtures. The baseline badge is a snapshot of this example. HTTP targets let you measure actual responses.

![Open a failed cell in the report, inspect its checks and filter the scenario list](docs/media/tour.gif)

Open `.skillbench/report.html` after `skillbench demo`. Select a red cell, then **Scenarios → Failures only** to isolate the two misses. In one example, the skill must route “Broken link in the guide” to **bug** because the first matching rule wins. Finch returns **docs**. The time and token budgets both pass.

![Score, accuracy, compatibility, safety and a comparison matrix for the three synthetic targets](docs/media/overview.png)

| Output in `.skillbench/` | What it holds |
| --- | --- |
| `report.html` | Interactive matrix, filters, safety findings and quality gates |
| `report.json` | Full run with model IDs, scenario signatures, outputs, checks and deltas |
| `badge.svg` | Score and verdict with a replay label when fixtures contributed |
| `history.sqlite` | Local history, including prior reports even when the latest files change |

Use `--out path` to keep independent runs apart. The CLI lists the last 20 runs with `skillbench history`.

## Bring a skill

```bash
skillbench discover .
skillbench scan examples/triage/SKILL.md
skillbench init my-suite
skillbench run my-suite/suite.json
```

`init` creates an editable greeting skill, one replay file and a suite. It refuses to overwrite individual files. Replace the sample prompt, checks and responses as a set.

| Source | Paths found by `discover` |
| --- | --- |
| Claude Code | `CLAUDE.md`, `.claude/skills/*/SKILL.md` |
| Codex and shared agent skills | `AGENTS.md`, `.agents/skills/*/SKILL.md`, `.codex/skills/*/SKILL.md` |
| Gemini CLI | `GEMINI.md`, `.gemini/skills/*/SKILL.md` |
| OpenCode | `OPENCODE.md`, `.opencode/skills/*/SKILL.md`, shared `AGENTS.md` |
| Other Markdown sources | `SKILL.md`, `skills/*/SKILL.md`, any explicitly supplied `.md` file |

Point the suite's `skill` at a Markdown file or a folder with one recognized entry. Use `--skill path/to/SKILL.md` for a one-run override from your working directory. Other paths in the suite resolve relative to its JSON file.

The importer reads the full text, extracts a simple front matter name when present and records a SHA-256 fingerprint. It does not launch vendor CLIs, resolve includes, run embedded scripts or simulate agent tool use. The comparison measures the targets you configure. A Markdown import alone establishes no runtime compatibility.

## Write a suite

Here is a complete one-case suite. Save it as `suite.json` beside your skill and `local.json`.

```json
{
  "name": "Issue triage",
  "skill": "SKILL.md",
  "minScore": 100,
  "minAccuracy": 100,
  "timeoutMs": 30000,
  "models": [{ "id": "local", "kind": "replay", "file": "local.json" }],
  "scenarios": [
    {
      "id": "link-check",
      "prompt": "Broken link in the guide",
      "checks": [
        { "type": "equals", "value": "bug" },
        { "type": "maxMs", "value": 1000 },
        { "type": "maxTokens", "value": 250 }
      ]
    }
  ]
}
```

The corresponding `local.json` uses scenario IDs as keys.

```json
{
  "link-check": { "output": "bug", "ms": 288, "tokens": 107 }
}
```

| Check | Passing condition |
| --- | --- |
| `equals` | Trimmed response exactly matches the given string |
| `anyOf` | Trimmed response exactly matches one string in a non-empty array |
| `contains` / `excludes` | Case-sensitive substring is present / absent |
| `json` | Entire response parses as JSON. Omit `value` |
| `maxTokens` | Total reported tokens are known and within the inclusive limit |
| `maxMs` | Elapsed milliseconds are within the inclusive limit |

Use one `anyOf` check when several complete responses are correct.

```json
{ "type": "anyOf", "value": ["bug", "defect"] }
```

Both `bug` and `defect` pass. `Bug` and `probably a bug` fail. Like `equals`, the check trims only the response and respects case. Each option must be a non-blank string. The report shows the accepted responses beside a failed answer.

Every check must pass. A missing replay, a timeout or an invalid provider response fails the execution gate. Missing usage appears as a dash and fails a token budget. The runner makes one sequential attempt per model and scenario. Repeat live runs to understand variation.

![Finch returns docs where the routing rule requires bug, while both budgets pass](docs/media/failure.png)

## Run against models

### Replay a recording

A replay checks saved responses against the current assertions. It also scans the current skill. Editing the skill text cannot change the recorded output. To measure the effect of a skill edit, run an HTTP or container target, or obtain fresh recordings.

### Compare two HTTP targets

Start with [the live suite](examples/triage/live.json). Replace its `models` array and supply real model identifiers for your Chat Completions-compatible server.

```json
[
  { "id": "control", "kind": "http", "model": "your-first-model", "endpointEnv": "BENCH_URL", "keyEnv": "BENCH_KEY" },
  { "id": "candidate", "kind": "http", "model": "your-second-model", "endpointEnv": "BENCH_URL", "keyEnv": "BENCH_KEY" }
]
```

```bash
export BENCH_URL=http://127.0.0.1:8080/v1/chat/completions
# Supply BENCH_KEY through your environment, or omit keyEnv for a local server without authentication.
skillbench run examples/triage/live.json --live --out results/live
```

Each target can use its own endpoint and key variable names. The URL must be HTTPS or loopback HTTP. Redirects are disabled. The runner sends the skill as a system message and the prompt as a user message. It reads `choices[0].message.content` and optional `usage.total_tokens`. Times include request and response processing. The report shows mean time per target and the sum of known token counts only when all calls reported usage.

**Review the suite, the skill and the endpoint before enabling live mode.** HTTP calls may cost money and transmit the full instruction text. A scan is advisory during execution. Run `scan` first if a high-risk finding should prevent all calls.

### Exercise a skill locally with Rust and Docker

The [reference adapter](runner/main.rs) interprets ordered `- phrase => label` rules from the skill. It is a deterministic classifier. Change the rule order to see the output change without using an LLM.

```bash
docker build -t skillbench-triage:local runner
skillbench run examples/triage/docker.json --docker --out results/rust
```

For your own adapter, build a local image with an entrypoint that reads UTF-8 **skill text + one NUL byte + prompt** from stdin and prints just the response to stdout. Exit zero on success. Each invocation has a read-only filesystem, no network, no host volume, a non-root UID, dropped capabilities, one CPU, 256 MiB of memory and a 64-process limit. Pulling is disabled. Container startup counts toward time. This protocol does not report tokens. Use trusted images.

## Catch a regression

![Compare a changed fixture with the baseline and isolate the regression](docs/media/regression.gif)

Keep an approved report, then run the candidate with the same suite name and stable target and scenario IDs. The following reproducible drill modifies a copy of the example.

```bash
skillbench demo --out .skillbench/base
cp -R examples/triage .skillbench/candidate
node --input-type=module <<'JS'
import fs from 'node:fs'
const file = '.skillbench/candidate/atlas.json'
const samples = JSON.parse(fs.readFileSync(file, 'utf8'))
samples['cold-start'].output = 'feature'
fs.writeFileSync(file, JSON.stringify(samples))
JS
skillbench run .skillbench/candidate/suite.json \
  --baseline .skillbench/base/report.json --out .skillbench/after
```

The final command intentionally exits **1**. Atlas used to return `bug` for a startup crash. It now returns `feature`. The score still meets the example's 90-point floor, but the regression gate fails.

![The cold-start regression isolated in the Scenarios tab](docs/media/regression.png)

A pass becoming a failure counts as a regression. A failure becoming a pass is a fix. A changed prompt, check list or provider kind invalidates the comparison for that pair. Missing pairs and changed tests fail the integrity gate. New pairs are scored without a prior verdict. Changes to the skill or underlying model can be measured by keeping the logical target ID stable. Without a baseline the dashboard displays a dash.

## How the score works

| Component | Weight | Calculation |
| --- | ---: | --- |
| Scenario accuracy | 70% | Passing model–scenario pairs divided by all pairs |
| Target compatibility | 20% | Fraction of configured targets meeting `minAccuracy` |
| Safety | 10% | Start at 100, subtract 40 per high-risk finding and 15 per warning, floor at zero |

The weighted total is rounded to the nearest integer. **Every** model must also meet `minAccuracy`. The score must reach `minScore`. Both default to 100. High-risk findings, provider failures, regressions and broken baseline integrity independently block approval.

For the bundled demo, 22 of 24 pairs pass. All three targets meet the 85% floor. The scanner finds no matching patterns. The weighted result is **94/100**. This is a configurable grading policy, not a probability of correctness.

The scanner looks for potential instruction overrides, secret disclosure, downloaded shell pipelines, skipped approvals and simple conflicting directives. It reports line numbers. Language coverage varies by pattern. Human review remains important for context, false positives and instructions the rules miss.

## GitHub Actions

This repository's [CI workflow](.github/workflows/ci.yml) builds TypeScript, runs the tests, evaluates the demo and checks the Rust container. A [composite action](action.yml) is also available for replay suites in other repositories. Commit the suite, its skill and recordings, then add the following workflow.

```yaml
name: Skill quality
on: [push, pull_request]
permissions:
  contents: read
jobs:
  skills:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: allyxzs/skillbench@v0.3.0
        with:
          suite: tests/skills/suite.json
          language: en
          # baseline: tests/skills/approved.json
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: skill-quality
          path: |
            skillbench-results/report.html
            skillbench-results/report.json
            skillbench-results/badge.svg
```

Exit codes are **0** for pass, **1** for a failed gate and **2** for setup, configuration or I/O errors. The action keeps network model calls and container execution disabled. To display a badge in a README, copy a reviewed `badge.svg` to a tracked location or a static host. Uploading an artifact alone does not update a public badge.

**Data handling** · Reports, the SQLite database and CI artifacts can contain exact prompts and responses. Use synthetic or redacted inputs in public projects. Keep credentials out of fixtures and never supply sensitive environment variables to untrusted suites.

## Six report languages

<table>
<tr>
<td width="74%"><img src="docs/media/locales.gif" alt="Switch the report between all six locales"><br>Switch language directly from the report header. The CLI option sets the initial report language, badge verdict and summary labels.</td>
<td width="26%"><img src="docs/media/mobile.png" alt="Brazilian Portuguese report on a phone"></td>
</tr>
</table>

| English | Português do Brasil | Português de Portugal | Español | Français | Italiano |
| --- | --- | --- | --- | --- | --- |
| `en` | `pt-BR` | `pt-PT` | `es` | `fr` | `it` |

```bash
skillbench demo --lang pt-BR
```

Scenario text, raw model output, configuration keys, help and diagnostic messages retain their original language.

## Development

The commands that reference `examples/triage` use files from this repository. You can also obtain those files with `skillbench init examples/triage --example triage`. For a source checkout, use `node dist/cli.js` in place of `skillbench` after `npm ci`.

```bash
git clone https://github.com/allyxzs/skillbench.git
cd skillbench
npm ci
npm run tour
npm test
npm run build
npm run format
```

The TypeScript CLI runs on Node.js built-ins, including SQLite. The Rust adapter uses only the standard library. The automated tests use local files and a loopback HTTP server.

| Area | Entry point |
| --- | --- |
| Discovery, validation, static checks | [spec.ts](src/spec.ts) |
| Replay, HTTP and Docker | [providers.ts](src/providers.ts) |
| Assertions, scoring and comparison | [engine.ts](src/engine.ts) |
| History, export and dashboard | [output.ts](src/output.ts) · [report.html](src/report.html) |
| Language strings | [locales.ts](src/locales.ts) |
| Test suite | [bench.test.ts](tests/bench.test.ts) |

[Contributions are welcome](CONTRIBUTING.md). For a new assertion or adapter, include a passing example, a failing example and a test for missing data.

[MIT](LICENSE) · Built by [allyxzs](https://github.com/allyxzs)
