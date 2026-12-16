import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { translator, labels, languages } from "./locales.ts";
import type { Report } from "./engine.ts";

export function history(dir: string, report?: Report): Report[] {
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(join(dir, "history.sqlite"));
  try {
    db.exec(
      "CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, suite TEXT, data TEXT)",
    );
    if (report)
      db.prepare("INSERT INTO runs VALUES (?, ?, ?)").run(
        report.id,
        report.suite,
        JSON.stringify(report),
      );
    return db
      .prepare("SELECT data FROM runs ORDER BY rowid DESC LIMIT 20")
      .all()
      .map((r) => JSON.parse(String(r.data)));
  } finally {
    db.close();
  }
}
export function save(dir: string, r: Report, lang: string) {
  const t = translator(lang);
  const data = JSON.stringify({ r, labels, languages, lang }).replaceAll(
    "<",
    "\\u003c",
  );
  const html = readFileSync(
    new URL("./report.html", import.meta.url),
    "utf8",
  ).replace('"SKILLBENCH_DATA"', () => data);
  const replay = r.models.some((m) => m.kind === "replay");
  const badge = `<svg xmlns="http://www.w3.org/2000/svg" width="244" height="24" role="img" aria-label="SkillBench ${r.score}/100 ${t(r.passed ? "pass" : "fail")}"><rect rx="4" width="244" height="24" fill="#171924"/><path fill="${r.passed ? "#13644a" : "#aa3325"}" d="M121 0H240Q244 0 244 4V20Q244 24 240 24H121Z"/><g font-family="Verdana,sans-serif" font-size="11" fill="#fff" text-anchor="middle"><text x="60" y="16">SkillBench${replay ? " · replay" : ""}</text><text x="182" y="16">${r.score}/100 · ${t(r.passed ? "pass" : "fail")}</text></g></svg>`;
  mkdirSync(dir, { recursive: true });
  for (const [file, body] of Object.entries({
    "report.html": html,
    "report.json": JSON.stringify(r, null, 2) + "\n",
    "badge.svg": badge,
  }))
    writeFileSync(join(dir, file), body);
  history(dir, r);
}
