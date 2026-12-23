import {
  mkdtemp,
  rm,
  writeFile,
  readFile,
  stat,
  copyFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { validRequest, resolveTool, execute } from "./compiler.mjs";

export async function traceCode(req) {
  if (!validRequest(req)) throw Error("Invalid code request");
  const tool = resolveTool(req.language);
  if (!tool) throw Error("未找到编译器");
  const dir = await mkdtemp(path.join(tmpdir(), "study408-demo-"));
  const exe = path.join(dir, "main.exe");
  const gdb = path.join(
    path.dirname(tool),
    process.platform === "win32" ? "gdb.exe" : "gdb",
  );
  const file = "main." + req.language;
  try {
    await Promise.all([
      writeFile(path.join(dir, file), req.code),
      writeFile(path.join(dir, "input.txt"), req.stdin || ""),
      writeFile(
        path.join(dir, "demo.c"),
        '#include <stdio.h>\n__attribute__((constructor)) static void demo_input(void){freopen("input.txt","r",stdin);setvbuf(stdout,NULL,_IONBF,0);}\n',
      ),
      copyFile(
        new URL("./trace.py", import.meta.url),
        path.join(dir, "trace.py"),
      ),
    ]);
    const build = await execute(
      tool,
      [
        "-g",
        "-O0",
        "-ftrivial-auto-var-init=zero",
        req.language === "c" ? "-std=c11" : "-std=c++17",
        file,
        "demo.c",
        "-o",
        exe,
      ],
      dir,
      "",
      10000,
      { left: 32768 },
    );
    if (build.exitCode !== 0 || build.timed)
      throw Error(build.stderr.slice(0, 500) || "编译超时");
    const budget = { left: 262144 };
    const run = await execute(
      gdb,
      [
        "-q",
        "-nx",
        "-batch",
        "-iex",
        "set auto-load safe-path " + path.dirname(tool).replaceAll("\\", "/"),
        "-iex",
        "set debuginfod enabled off",
        "-ex",
        "source trace.py",
        "main.exe",
      ],
      dir,
      "",
      12000,
      budget,
    );
    if (run.timed) throw Error("演示超时，请缩小输入或检查循环。");
    const filename = path.join(dir, "frames.json");
    if (
      run.exitCode !== 0 ||
      !(await stat(filename).catch(() => null))?.isFile()
    )
      throw Error(
        run.stderr.slice(-600) ||
          "无法读取轨迹，请确认本机安装了支持 Python 的 GDB。",
      );
    if ((await stat(filename)).size > 6000000)
      throw Error("轨迹过大，请缩小输入。");
    const data = JSON.parse(await readFile(filename, "utf8"));
    if (
      !Array.isArray(data.frames) ||
      !data.frames.length ||
      data.frames.length > 480 ||
      data.frames.some(
        (f) =>
          !Number.isSafeInteger(f?.line) ||
          f.line < 1 ||
          typeof f.fn !== "string" ||
          !f.vars ||
          typeof f.vars !== "object" ||
          !Object.values(f.vars).every((v) => typeof v === "string"),
      ) ||
      typeof data.limited !== "boolean" ||
      !(data.exit === null || Number.isInteger(data.exit))
    )
      throw Error("未采集到源码步骤。");
    return {
      frames: data.frames,
      limited: data.limited,
      exit: data.exit,
      output: run.stdout.slice(0, 4096) + (run.stdout.length > 4096 ? "…" : ""),
    };
  } finally {
    await rm(dir, {
      recursive: true,
      force: true,
      maxRetries: 4,
      retryDelay: 80,
    });
  }
}
