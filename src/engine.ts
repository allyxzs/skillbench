import { randomUUID } from "node:crypto";
import { type Scenario, type Suite, hash, importSkill } from "./spec.ts";
import { provider, type Sample, type Permissions } from "./providers.ts";

export function evaluate(s: Sample, scenario: Scenario) {
  return scenario.checks.map((check) => {
    const value = check.value;
    let ok = false;
    switch (check.type) {
      case "equals":
        ok = s.output.trim() === value;
        break;
      case "anyOf":
        ok = check.value.includes(s.output.trim());
        break;
      case "contains":
        ok = s.output.includes(String(value));
        break;
      case "excludes":
        ok = !s.output.includes(String(value));
        break;
      case "json":
        try {
          JSON.parse(s.output);
          ok = true;
        } catch {}
        break;
      case "maxTokens":
        ok = s.tokens !== null && s.tokens <= Number(value);
        break;
      case "maxMs":
        ok = s.ms <= Number(value);
        break;
    }
    return { ...check, ok };
  });
}

type Row = Sample & {
  model: string;
  id: string;
  prompt: string;
  signature: string;
  checks: ReturnType<typeof evaluate>;
  ok: boolean;
  error?: string;
  change: string;
  previous?: Sample;
};
type Reference = {
  score: number;
  passed: boolean;
  suite: string;
  rows: Row[];
  id: string;
};

export async function run(
  s: Suite,
  permissions: Permissions = {},
  baseline?: Reference,
) {
  const { text, ...skill } = importSkill(s.skill);
  if (
    baseline &&
    (baseline.suite !== s.name ||
      !Array.isArray(baseline.rows) ||
      !baseline.rows.length)
  )
    throw Error("Incompatible baseline");
  const runners = s.models.map((m) =>
    provider(m, text, s.timeoutMs, permissions),
  );
  const rows: Row[] = [];
  for (const [i, m] of s.models.entries()) {
    for (const c of s.scenarios) {
      const start = performance.now();
      let sample: Sample, error: string | undefined;
      try {
        sample = await runners[i](c.id, c.prompt);
      } catch (e) {
        const message = e instanceof Error ? e.message : "";
        error =
          /^(HTTP \d+|Container failed: \d+|Container timeout|Output limit exceeded|Docker unavailable|Missing assistant text)$/.test(
            message,
          )
            ? message
            : "Provider failed or timed out";
        sample = {
          output: "",
          tokens: null,
          ms: Math.round(performance.now() - start),
        };
      }
      const checks = evaluate(sample, c);
      const ok = !error && checks.every((x) => x.ok);
      const signature = hash(
        JSON.stringify([
          c.prompt,
          c.checks.map((a) => [a.type, a.value]),
          m.kind,
        ]),
      );
      const old = baseline?.rows.find((r) => r.model === m.id && r.id === c.id);
      const change = !baseline
        ? "none"
        : !old
          ? "new"
          : old.signature !== signature
            ? "changed"
            : old.ok === ok
              ? "same"
              : ok
                ? "fixed"
                : "regression";
      rows.push({
        ...sample,
        id: c.id,
        prompt: c.prompt,
        signature,
        model: m.id,
        error,
        ok,
        checks,
        change,
        previous:
          old && (change === "regression" || change === "fixed")
            ? { output: old.output, ms: old.ms, tokens: old.tokens }
            : undefined,
      });
    }
  }
  const missing =
    baseline?.rows
      .filter((r) => !rows.some((x) => x.model === r.model && x.id === r.id))
      .map((r) => [r.model, r.id]) ?? [];
  const models = s.models.map((m) => {
    const results = rows.filter((r) => r.model === m.id);
    const passed = results.filter((r) => r.ok).length;
    const accuracy = (100 * passed) / results.length;
    return {
      id: m.id,
      kind: m.kind,
      source:
        m.kind === "http"
          ? m.model
          : m.kind === "docker"
            ? m.image
            : m.file.split(/[\\/]/).pop(),
      accuracy,
      passed,
      compatible: accuracy >= s.minAccuracy,
      ms: Math.round(results.reduce((a, r) => a + r.ms, 0) / results.length),
      tokens: results.some((r) => r.tokens === null)
        ? null
        : results.reduce((a, r) => a + (r.tokens ?? 0), 0),
    };
  });
  const accuracy = (rows.filter((r) => r.ok).length * 100) / rows.length;
  const compatibility =
    (models.filter((m) => m.compatible).length * 100) / models.length;
  const high = skill.findings.some((f) => f.level === "high");
  const safety = Math.max(
    0,
    100 -
      skill.findings.reduce((a, f) => a + (f.level === "high" ? 40 : 15), 0),
  );
  const regressions = rows.filter((r) => r.change === "regression").length;
  const score = Math.round(0.7 * accuracy + 0.2 * compatibility + 0.1 * safety);
  const gates = {
    score: score >= s.minScore,
    coverage: models.every((m) => m.compatible),
    safety: !high,
    regression: regressions === 0,
    integrity: !missing.length && !rows.some((r) => r.change === "changed"),
    providers: !rows.some((r) => r.error),
  };
  return {
    version: 1,
    demo: false,
    id: randomUUID(),
    date: new Date().toISOString(),
    suite: s.name,
    skill,
    rows,
    models,
    score,
    accuracy,
    compatibility,
    safety,
    regressions,
    missing,
    gates,
    minScore: s.minScore,
    minAccuracy: s.minAccuracy,
    baselineScore: baseline?.score,
    baselinePassed: baseline?.passed,
    baseline: baseline?.id ?? null,
    passed: Object.values(gates).every(Boolean),
  };
}
export type Report = Awaited<ReturnType<typeof run>>;
