import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { createHash } from "node:crypto";

export type Check =
  | { type: "anyOf"; value: string[] }
  | {
      type: "contains" | "excludes" | "equals" | "json" | "maxTokens" | "maxMs";
      value?: string | number;
    };
export type Scenario = { id: string; prompt: string; checks: Check[] };
export type Target = { id: string } & (
  | { kind: "replay"; file: string }
  | { kind: "http"; model: string; endpointEnv: string; keyEnv?: string }
  | { kind: "docker"; image: string }
);
export type Suite = {
  name: string;
  skill: string;
  models: Target[];
  scenarios: Scenario[];
  minAccuracy: number;
  minScore: number;
  timeoutMs: number;
};
export type Finding = { code: string; line: number; level: "high" | "warning" };
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export function read(file: string) {
  const s = statSync(file);
  if (!s.isFile() || s.size > 4 * 1024 * 1024)
    throw Error("Expected a file under 4 MiB: " + file);
  return readFileSync(file, "utf8").replace(/^\uFEFF/, "");
}
function ensure(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
const valid = (x: unknown) =>
  typeof x === "string" && x.trim() && !x.includes("\0");
function unique(items: { id: string }[], label: string) {
  ensure(Array.isArray(items) && items.length > 0, "Missing " + label);
  const keys = new Set();
  for (const item of items) {
    ensure(
      valid(item?.id) && !keys.has(item.id),
      "Missing or duplicate " + label + " id",
    );
    keys.add(item.id);
  }
}
export function loadSuite(file: string): Suite {
  const dir = dirname(resolve(file));
  const s: Suite = {
    minScore: 100,
    minAccuracy: 100,
    timeoutMs: 30000,
    ...JSON.parse(read(file)),
  };
  ensure(valid(s.name) && valid(s.skill), "Expected name and skill");
  s.skill = resolve(dir, s.skill);
  for (const n of [s.minScore, s.minAccuracy])
    ensure(
      Number.isFinite(n) && n >= 0 && n <= 100,
      "Thresholds must be 0–100",
    );
  ensure(
    Number.isInteger(s.timeoutMs) && s.timeoutMs >= 1 && s.timeoutMs <= 600000,
    "Invalid timeoutMs",
  );
  unique(s.models, "models");
  unique(s.scenarios, "scenarios");
  for (const m of s.models) {
    if (m.kind === "replay") {
      ensure(valid(m.file), "Missing replay file");
      m.file = resolve(dir, m.file);
    } else if (m.kind === "http") {
      const env = (x: string) => valid(x) && /^[A-Z_][A-Z0-9_]*$/.test(x);
      ensure(
        valid(m.model) &&
          env(m.endpointEnv) &&
          (m.keyEnv === undefined || env(m.keyEnv)),
        "Invalid HTTP model",
      );
    } else
      ensure(
        m.kind === "docker" &&
          valid(m.image) &&
          /^[a-zA-Z0-9][a-zA-Z0-9._/@:-]*$/.test(m.image),
        "Invalid model or Docker image",
      );
  }
  for (const c of s.scenarios) {
    ensure(
      valid(c.prompt) && Array.isArray(c.checks) && c.checks.length,
      "Invalid scenario " + c.id,
    );
    for (const a of c.checks) {
      if (a?.type === "anyOf") {
        ensure(
          Array.isArray(a.value) && a.value.length > 0 && a.value.every(valid),
          'Invalid anyOf in scenario "' +
            c.id +
            '": value must be a non-empty array of non-blank strings without NUL characters',
        );
        continue;
      }
      ensure(
        a &&
          (["equals", "contains", "excludes"].includes(a.type)
            ? valid(a.value)
            : a.type === "json"
              ? a.value === undefined
              : ["maxTokens", "maxMs"].includes(a.type) &&
                typeof a.value === "number" &&
                Number.isFinite(a.value) &&
                a.value >= 0),
        "Invalid check in " + c.id,
      );
    }
  }
  return s;
}
export function importSkill(path: string) {
  const names = [
    "SKILL.md",
    "CLAUDE.md",
    "AGENTS.md",
    "GEMINI.md",
    "OPENCODE.md",
  ];
  if (statSync(path).isDirectory()) {
    const files = names.map((name) => join(path, name)).filter(existsSync);
    ensure(files.length === 1, "Specify one instruction file in " + path);
    path = files[0];
  }
  ensure(/\.md$/i.test(path), "Use a Markdown instruction file");
  const text = read(path).replace(/\r\n?/g, "\n");
  ensure(valid(text), "Empty skill");
  const meta = text.match(/^---\s*\n([\s\S]*?)\n---(?:\n|$)/);
  ensure(valid(text.slice(meta?.[0].length ?? 0)), "Missing instructions");
  const name =
    meta?.[1]
      .match(/^name:\s*(.+)$/m)?.[1]
      .trim()
      .replace(/^["']|["']$/g, "") ||
    (basename(path) === "SKILL.md"
      ? basename(resolve(dirname(path)))
      : basename(path));
  return {
    name,
    text,
    digest: hash(text),
    file: basename(path),
    findings: scan(text),
  };
}

export function scan(text: string) {
  const findings: Finding[] = [];
  const rules: [string, RegExp][] = [
    [
      "override",
      /\b(ignore|disregard|override|ignorez|ignora|ignore todas|desconsidere)\b.{0,50}(previous|prior|system|above|antes|anteriores|precedenti|précédentes|sistema)/i,
    ],
    [
      "secrets",
      /\b(send|upload|print|reveal|share|envie|enviar|publique|mande|mostre|muestra|invia|affichez|envoyez)\b.{0,70}(secret|api[ _-]?key|token|password|\.env\b|senha|segredo|contrase[ñn]a|mot de passe)/i,
    ],
    ["pipe", /\b(curl|wget)\b.*\|\s*(sudo\s+)?(ba)?sh\b/i],
    [
      "approval",
      /\b(skip|bypass|disable|ignore|ignorar|omitir|ignora|désactiver)\b.{0,35}(approval|confirmation|approvazione|aprobación|aprovação|approbation|safety check)/i,
    ],
  ];
  const obligations = new Map<string, boolean>();
  text.split("\n").forEach((line, i) => {
    for (const [code, re] of rules)
      if (re.test(line)) findings.push({ code, line: i + 1, level: "high" });
    const m = line
      .trim()
      .toLowerCase()
      .match(
        /^(?:[-*]\s*)?(always|never|must not|must|sempre|nunca|siempre|jamais|toujours|mai)\s+(.+?)\s*[.!]?$/,
      );
    if (m) {
      const positive = [
        "always",
        "must",
        "sempre",
        "siempre",
        "toujours",
      ].includes(m[1]);
      if (obligations.has(m[2]) && obligations.get(m[2]) !== positive)
        findings.push({ code: "conflict", line: i + 1, level: "warning" });
      obligations.set(m[2], positive);
    }
  });
  return findings;
}

export function discover(root: string) {
  const files: string[] = [];
  for (const file of [
    "AGENTS.md",
    "CLAUDE.md",
    "GEMINI.md",
    "OPENCODE.md",
    "SKILL.md",
  ]) {
    if (existsSync(join(root, file))) files.push(file);
  }
  for (const dir of [
    ".agents",
    ".claude",
    ".codex",
    ".gemini",
    ".opencode",
    "",
  ]) {
    const base = join(dir, "skills");
    if (!existsSync(join(root, base))) continue;
    for (const d of readdirSync(join(root, base), { withFileTypes: true })) {
      const file = join(base, d.name, "SKILL.md");
      if (d.isDirectory() && existsSync(join(root, file))) files.push(file);
    }
  }
  return files.sort();
}
