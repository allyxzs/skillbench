import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { loadSuite } from "./spec.ts";
import { run } from "./engine.ts";
import { save } from "./output.ts";
import { translator } from "./locales.ts";

const examples = fileURLToPath(new URL("../examples/", import.meta.url));
const starters = ["greeting", "triage", "json"];

export function init(dir: string, example = "greeting") {
  if (!starters.includes(example))
    throw Error("Choose --example " + starters.join(", "));
  const from = join(examples, example);
  const files = readdirSync(from);
  const conflict = files.find((file) => existsSync(join(dir, file)));
  if (conflict) throw Error("File already exists: " + join(dir, conflict));
  mkdirSync(dir, { recursive: true });
  for (const file of files)
    copyFileSync(join(from, file), join(dir, file), constants.COPYFILE_EXCL);
  return join(dir, "suite.json");
}

// Demonstrate the real baseline comparison offline. Only the packaged recording changes.
export async function tour(dir: string, lang: string) {
  const t = translator(lang);
  const suite = loadSuite(join(examples, "triage", "suite.json"));
  const base = await run(suite);
  const target = suite.models.find((m) => m.id === "Atlas");
  if (target?.kind !== "replay") throw Error("Missing tour target");
  target.file = join(examples, "triage", "atlas-candidate.json");
  const after = await run(suite, {}, base);
  const delta = after.rows.find((x) => x.change === "regression");
  if (
    !base.passed ||
    after.passed ||
    !delta ||
    after.regressions !== 1 ||
    Object.entries(after.gates).some(([key, ok]) => key !== "regression" && !ok)
  )
    throw Error("Tour did not reproduce the expected regression");
  base.demo = after.demo = true;
  save(join(dir, "before"), base, lang);
  save(dir, after, lang);
  console.log(
    [
      "",
      "  SkillBench  /  " + t("demo"),
      "  " + delta.model + " · " + delta.id + "   “" + delta.prompt + "”",
      "",
      "  " +
        t("baseline") +
        "   " +
        base.score +
        "/100  " +
        t("pass") +
        "   " +
        delta.previous?.output,
      "  " +
        t("candidate") +
        "   " +
        after.score +
        "/100  " +
        t("fail") +
        "   " +
        delta.output,
      "",
      "  " +
        t("regression") +
        "   " +
        delta.previous?.output +
        " → " +
        delta.output,
      "  " + t("blocked"),
      "  " + t("report") + "   " + join(dir, "report.html"),
      "",
    ].join("\n"),
  );
}
