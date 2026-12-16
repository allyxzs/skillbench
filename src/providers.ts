import { spawn, execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { read, type Target } from "./spec.ts";

export type Sample = { output: string; ms: number; tokens: number | null };
export type Permissions = { live?: boolean; docker?: boolean };
const maxBytes = 1024 * 1024;

function container(
  image: string,
  input: string,
  timeout: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const name = "skillbench-" + randomUUID();
    const child = spawn(
      "docker",
      [
        "run",
        "--rm",
        "--pull=never",
        "--name",
        name,
        "--network=none",
        "--read-only",
        "--cap-drop=ALL",
        "--security-opt=no-new-privileges",
        "--memory=256m",
        "--pids-limit=64",
        "--cpus=1",
        "--user=65534:65534",
        "-i",
        image,
      ],
      { stdio: ["pipe", "pipe", "ignore"] },
    );
    const chunks: Buffer[] = [];
    let bytes = 0;
    const stop = (reason: string) => {
      clearTimeout(timer);
      child.kill("SIGKILL");
      execFile("docker", ["rm", "-f", name], { timeout: 5000 }, () => {});
      reject(Error(reason));
    };
    const timer = setTimeout(() => stop("Container timeout"), timeout);
    child.on("error", () => {
      clearTimeout(timer);
      reject(Error("Docker unavailable"));
    });
    child.stdout.on("data", (buf: Buffer) => {
      bytes += buf.length;
      if (bytes > maxBytes) stop("Output limit exceeded");
      else chunks.push(buf);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) reject(Error("Container failed: " + code));
      else resolve(Buffer.concat(chunks).toString().trimEnd());
    });
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}
function tokens(n: unknown): number | null {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : null;
}
async function http(
  endpoint: URL,
  key: string | undefined,
  model: string,
  skill: string,
  prompt: string,
  timeout: number,
) {
  const response = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(timeout),
    headers: {
      "Content-Type": "application/json",
      ...(key ? { Authorization: "Bearer " + key } : {}),
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: skill },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!response.ok || !response.body) throw Error("HTTP " + response.status);
  const buffers: Uint8Array[] = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > maxBytes) throw Error("Output limit exceeded");
    buffers.push(chunk);
  }
  const data = JSON.parse(Buffer.concat(buffers).toString());
  const output = data.choices?.[0]?.message?.content;
  if (typeof output !== "string") throw Error("Missing assistant text");
  return { output, tokens: tokens(data.usage?.total_tokens) };
}
export function provider(
  m: Target,
  skill: string,
  timeout: number,
  permissions: Permissions,
) {
  if (m.kind === "replay") {
    const samples = JSON.parse(read(m.file));
    return async (id: string, _prompt: string): Promise<Sample> => {
      const s = samples?.[id];
      if (
        typeof s?.output !== "string" ||
        !Number.isFinite(s.ms) ||
        s.ms < 0 ||
        (s.tokens != null && tokens(s.tokens) === null)
      )
        throw Error("Invalid or missing replay: " + id);
      return { output: s.output, ms: s.ms, tokens: tokens(s.tokens) };
    };
  }
  let invoke: (prompt: string) => Promise<Omit<Sample, "ms">>;
  if (m.kind === "http") {
    if (!permissions.live)
      throw Error("HTTP disabled. Review your suite, then pass --live.");
    const url = new URL(process.env[m.endpointEnv] || "");
    if (
      url.username ||
      url.password ||
      !(
        url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
      )
    )
      throw Error("Use HTTPS or a loopback server");
    const key = m.keyEnv ? process.env[m.keyEnv] : undefined;
    if (m.keyEnv && !key) throw Error("Missing " + m.keyEnv);
    invoke = (prompt) => http(url, key, m.model, skill, prompt, timeout);
  } else {
    if (!permissions.docker)
      throw Error("Container execution requires --docker");
    invoke = async (prompt) => ({
      output: await container(m.image, skill + "\0" + prompt, timeout),
      tokens: null,
    });
  }
  return async (_id: string, prompt: string): Promise<Sample> => {
    const start = performance.now();
    const result = await invoke(prompt);
    return { ...result, ms: Math.round(performance.now() - start) };
  };
}
