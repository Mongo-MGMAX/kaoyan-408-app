import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
export { loadContentBanks } from "./banks.mjs";

const msys = "C:/msys64/ucrt64/bin";
const commands = { c: "gcc", cpp: "g++" };
const win = process.platform === "win32";
export function resolveTool(language) {
  const name = commands[language] + (win ? ".exe" : "");
  const dirs = [
    ...(win ? [msys] : []),
    ...(process.env.PATH || "").split(path.delimiter),
  ];
  return (
    dirs
      .filter(path.isAbsolute)
      .map((d) => path.join(d, name))
      .find(existsSync) || ""
  );
}
export function validRequest(r) {
  return (
    !!r &&
    typeof r === "object" &&
    !Array.isArray(r) &&
    Object.getPrototypeOf(r) === Object.prototype &&
    Object.keys(r).every((k) =>
      ["language", "code", "stdin", "timeoutMs"].includes(k),
    ) &&
    typeof r.language === "string" &&
    Object.hasOwn(commands, r.language) &&
    typeof r.code === "string" &&
    Buffer.byteLength(r.code) <= 131072 &&
    (r.stdin === undefined ||
      (typeof r.stdin === "string" && Buffer.byteLength(r.stdin) <= 1048576)) &&
    (r.timeoutMs === undefined ||
      (Number.isSafeInteger(r.timeoutMs) && r.timeoutMs > 0))
  );
}
const live = new Set();
function stop(child) {
  if (!child.pid || child.exitCode !== null) return;
  if (!win) {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      child.kill("SIGKILL");
    }
    return;
  }
  const killer = spawn(
    path.join(process.env.SystemRoot, "System32", "taskkill.exe"),
    ["/PID", String(child.pid), "/T", "/F"],
    { windowsHide: true, stdio: "ignore", timeout: 1500 },
  );
  const fallback = () => {
    if (child.exitCode === null) child.kill("SIGKILL");
  };
  killer.on("error", fallback).on("close", fallback);
}
export function stopRuns() {
  for (const child of live) stop(child);
}
export function execute(command, args, cwd, stdin, ms, budget) {
  return new Promise((resolve, reject) => {
    const env = {
      PATH: [
        path.dirname(command),
        ...(win ? [msys] : []),
        process.env.PATH,
      ].join(path.delimiter),
      LANG: "C",
      LC_ALL: "C",
      TEMP: cwd,
      TMP: cwd,
      TMPDIR: cwd,
    };
    for (const key of ["SystemRoot", "WINDIR", "SystemDrive", "PATHEXT"])
      if (process.env[key]) env[key] = process.env[key];
    const child = spawn(command, args, {
      cwd,
      env,
      shell: false,
      windowsHide: true,
      detached: !win,
    });
    live.add(child);
    const out = [],
      err = [];
    let timed = false;
    const timer = setTimeout(() => {
      timed = true;
      stop(child);
    }, ms);
    function collect(parts, b) {
      const n = Math.min(b.length, budget.left);
      if (n) parts.push(b.subarray(0, n));
      budget.left -= n;
      if (n < b.length) budget.truncated = true;
    }
    child.stdout.on("data", (b) => collect(out, b));
    child.stderr.on("data", (b) => collect(err, b));
    child.stdin.on("error", () => {});
    child.stdin.end(stdin);
    child.on("error", reject);
    child.on("close", (exitCode) => {
      clearTimeout(timer);
      live.delete(child);
      resolve({
        exitCode,
        timed,
        stdout: Buffer.concat(out).toString(),
        stderr: Buffer.concat(err).toString(),
      });
    });
  });
}
export async function detectToolchains() {
  return Promise.all(
    Object.keys(commands).map(async (language) => {
      const command = resolveTool(language);
      const info = { language, command, available: false, version: "" };
      if (command)
        try {
          const r = await execute(command, ["--version"], tmpdir(), "", 3000, {
            left: 4096,
          });
          info.available = r.exitCode === 0 && !r.timed;
          info.version = (r.stdout || r.stderr).split(/\r?\n/)[0];
        } catch {}
      return info;
    }),
  );
}
export async function runCode(req) {
  const start = performance.now(),
    r = {
      ok: false,
      phase: "error",
      stdout: "",
      stderr: "",
      exitCode: null,
      durationMs: 0,
      compilerUsed: "",
      diagnostics: [],
    };
  let dir;
  try {
    if (!validRequest(req)) throw Error("Invalid code request");
    const { language, code, stdin = "", timeoutMs = 5000 } = req;
    const limit = Math.min(10000, timeoutMs),
      tool = resolveTool(language);
    if (!tool) throw Error("Toolchain unavailable");
    r.compilerUsed = tool;
    dir = await mkdtemp(path.join(tmpdir(), "study408-"));
    const file = "main." + language;
    await writeFile(path.join(dir, file), code);
    const budget = { left: 256 * 1024 };
    const exe = path.join(dir, win ? "main.exe" : "main");
    const stages = [
      [
        tool,
        [
          "-O2",
          "-Wall",
          "-Wextra",
          language === "c" ? "-std=c11" : "-std=c++17",
          "-fdiagnostics-color=never",
          file,
          "-o",
          exe,
        ],
        "compile",
      ],
      [exe, [], "run"],
    ];
    for (const [command, args, phase] of stages) {
      const remaining = Math.floor(limit - (performance.now() - start));
      if (remaining <= 0) {
        r.phase = "timeout";
        r.exitCode = null;
        break;
      }
      const x = await execute(
        command,
        args,
        dir,
        phase === "run" ? stdin : "",
        remaining,
        budget,
      );
      r.stdout += x.stdout;
      r.stderr += x.stderr;
      r.exitCode = x.exitCode;
      r.phase = x.timed ? "timeout" : phase;
      if (phase === "compile")
        for (const m of x.stderr.matchAll(
          /main\.c(?:pp)?:(\d+):(\d+):\s*(?:fatal )?(error|warning):\s*(.*)/g,
        ))
          r.diagnostics.push({
            line: +m[1],
            col: +m[2],
            severity: m[3],
            message: m[4].trim(),
          });
      if (x.timed || x.exitCode !== 0) break;
      r.ok = phase === "run";
    }
    r.truncated = !!budget.truncated;
  } catch (e) {
    r.phase = "error";
    r.stderr += e.message;
  } finally {
    if (dir)
      try {
        await rm(dir, {
          recursive: true,
          force: true,
          maxRetries: 5,
          retryDelay: 100,
        });
      } catch {
        r.ok = false;
        r.phase = "error";
        r.stderr += "\nTemporary directory cleanup failed";
      }
    r.durationMs = Math.round(performance.now() - start);
    let left = 262144;
    for (const field of ["stdout", "stderr"]) {
      const bytes = Buffer.from(r[field]);
      if (bytes.length > left) {
        r.truncated = true;
        r[field] = bytes
          .subarray(0, left)
          .toString()
          .replace(/\uFFFD$/, "");
      }
      left -= Buffer.byteLength(r[field]);
    }
  }
  return r;
}
