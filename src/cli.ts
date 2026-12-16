#!/usr/bin/env node
import { parseArgs } from "node:util";
import { discover, read, loadSuite, importSkill } from "./spec.ts";
import { run } from "./engine.ts";
import { history, save } from "./output.ts";
import { translator } from "./locales.ts";
import { fileURLToPath } from "node:url";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

async function main() {
  const {
    positionals: [cmd, file],
    values: v,
  } = parseArgs({
    allowPositionals: true,
    options: {
      skill: { type: "string" },
      lang: { type: "string", default: "en" },
      out: { type: "string", default: ".skillbench" },
      baseline: { type: "string" },
      live: { type: "boolean" },
      docker: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  const t = translator(v.lang);
  if (!cmd || v.help || cmd === "help") {
    console.log(`SkillBench 0.1.0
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
  if (cmd === "init") {
    const dir = file || ".";
    mkdirSync(dir, { recursive: true });
    const suite = {
      name: "Greeting",
      skill: "SKILL.md",
      models: [{ kind: "replay", id: "sample", file: "sample.json" }],
      scenarios: [
        {
          id: "hello",
          prompt: "Say hello",
          checks: [{ type: "equals", value: "Hello!" }],
        },
      ],
    };
    const files = {
      "SKILL.md":
        "---\nname: greeting\ndescription: A tiny example.\n---\nReply with Hello!",
      "sample.json": JSON.stringify(
        { hello: { output: "Hello!", ms: 12, tokens: 7 } },
        null,
        2,
      ),
      "suite.json": JSON.stringify(suite, null, 2),
    };
    for (const [name, data] of Object.entries(files))
      writeFileSync(join(dir, name), data + "\n", { flag: "wx" });
    console.log(join(dir, "suite.json"));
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
    for (const r of history(v.out))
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
  save(v.out, r, v.lang);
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
  console.log("  " + join(v.out, "report.html") + "\n");
  if (!r.passed) process.exitCode = 1;
}
main().catch((e) => {
  console.error("SkillBench:", e.message);
  process.exitCode = 2;
});
