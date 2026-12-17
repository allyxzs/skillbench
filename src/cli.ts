#!/usr/bin/env node
import { parseArgs } from "node:util";
import { discover, read, loadSuite, importSkill } from "./spec.ts";
import { run } from "./engine.ts";
import { history, save } from "./output.ts";
import { translator } from "./locales.ts";
import { fileURLToPath } from "node:url";
import { init, tour } from "./starters.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const { version } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

async function main() {
  const {
    positionals: [cmd, file],
    values: v,
  } = parseArgs({
    allowPositionals: true,
    options: {
      example: { type: "string" },
      version: { type: "boolean", short: "V" },
      skill: { type: "string" },
      lang: { type: "string", default: "en" },
      out: { type: "string" },
      baseline: { type: "string" },
      live: { type: "boolean" },
      docker: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  const t = translator(v.lang);
  if (v.version) {
    console.log(version);
    return;
  }
  if (!cmd || v.help || cmd === "help") {
    console.log(`SkillBench ${version}
  tour                         Catch a regression in two offline runs
  --example greeting|triage|json  Starter for init
  init [directory]             Create a small, editable replay suite
  discover [directory]         Find agent instruction files
  --skill <file.md>            Override the suite's skill from the working directory
  scan <file.md|directory>     Inspect a skill without sending any requests
  run [suite.json]             Evaluate scenarios and write a quality report
  demo                         Run the bundled synthetic benchmark
  history                      List the last 20 local runs
  --baseline <report.json>     Compare with a previous report
  --out <directory>            Default: .skillbench
  --lang en|pt-BR|pt-PT|es|fr|it
  --live                       Allow HTTP targets
  --docker                     Allow local Docker images`);
    return;
  }
  if (v.example && cmd !== "init") throw Error("--example requires init");
  if (cmd === "tour") {
    if (v.baseline || v.skill || v.docker || v.live || file)
      throw Error("tour supports --out and --lang only");
    await tour(v.out === undefined ? ".skillbench/tour" : v.out, v.lang);
    return;
  }
  const out = v.out ?? ".skillbench";
  if (cmd === "init") {
    const path = init(file || ".", v.example);
    console.log(path);
    console.log("skillbench run " + JSON.stringify(path));
    return;
  }
  if (cmd === "discover") {
    for (const f of discover(file || ".")) console.log(f);
    return;
  }
  if (cmd === "scan") {
    const s = importSkill(file || ".");
    console.log(s.name, s.digest);
    for (const f of s.findings)
      console.log(t(f.level), t("line"), f.line, t(f.code));
    if (!s.findings.length) console.log(t("clean"));
    if (s.findings.some((f) => f.level === "high")) process.exitCode = 1;
    return;
  }
  if (cmd === "history") {
    console.log(t("history"));
    for (const r of history(out))
      console.log(
        r.date,
        r.suite,
        r.score + "/100",
        t(r.passed ? "pass" : "fail"),
        r.id,
      );
    return;
  }
  if (!["demo", "run"].includes(cmd))
    throw Error("Unknown command. See --help");
  const suite = loadSuite(
    cmd === "demo"
      ? fileURLToPath(new URL("../examples/triage/suite.json", import.meta.url))
      : file || "suite.json",
  );
  if (v.skill) suite.skill = v.skill;
  const r = await run(
    suite,
    v,
    v.baseline ? JSON.parse(read(v.baseline)) : undefined,
  );
  r.demo = cmd === "demo";
  save(out, r, v.lang);
  console.log("\n  SkillBench  /  " + r.suite + "  ·  " + r.skill.name + "\n");
  for (const m of r.models)
    console.log(
      "  " + m.id.padEnd(16),
      m.kind.padEnd(8),
      m.passed + "/" + suite.scenarios.length,
      "  ",
      m.ms + " ms",
      "  ",
      m.tokens ?? "—",
      t("tokens"),
    );
  console.log();
  for (const row of r.rows.filter((x) => !x.ok || x.change === "changed"))
    console.log(
      "  ×",
      row.model,
      "/",
      row.id,
      "·",
      row.error ||
        row.checks
          .filter((a) => !a.ok)
          .map((a) => a.type)
          .join(", ") ||
        t(row.change),
    );
  for (const [key, ok] of Object.entries(r.gates))
    if (!ok) console.log("  ×", t(key));
  console.log(
    "\n  " +
      t("report") +
      "   " +
      r.score +
      "/100   " +
      t(r.passed ? "pass" : "fail"),
  );
  console.log(
    "  " + t("accuracy"),
    r.accuracy.toFixed(1) + "%  ·  " + t("regressions"),
    r.baseline ? r.regressions : "—",
  );
  console.log("  " + join(out, "report.html") + "\n");
  if (!r.passed) process.exitCode = 1;
}
main().catch((e) => {
  console.error("SkillBench:", e.message);
  process.exitCode = 2;
});
