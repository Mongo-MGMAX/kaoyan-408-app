import { lstat, readFile, readdir, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../content", import.meta.url));
export function loadContentBanks() {
  return scan(root);
}
// Test seam only. The IPC never accepts a directory from the renderer.
export async function scan(base) {
  const data = {
    questions: [],
    bankFiles: [],
    mockPapers: [],
    gapInventory: null,
    conflicts: [],
  };
  async function safe(file, directory = false) {
    const info = await lstat(file);
    if (
      info.isSymbolicLink() ||
      path.resolve(await realpath(file)) !== path.resolve(file) ||
      (directory
        ? !info.isDirectory()
        : !info.isFile() || info.size > 16 * 1024 * 1024 || info.nlink !== 1)
    )
      throw Error("Unsafe path or size");
  }
  async function json(file) {
    await safe(file);
    return JSON.parse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""));
  }
  function report(file, e) {
    if (e.code !== "ENOENT")
      console.warn("408 skipped", path.basename(file), e.code || e.name);
  }
  try {
    base = path.join(await realpath(path.dirname(base)), path.basename(base));
    await safe(base, true);
  } catch (e) {
    report(base, e);
    return data;
  }
  const banks = path.join(base, "banks");
  try {
    await safe(banks, true);
    for (const file of (await readdir(banks)).sort()) {
      if (!/^[^/\\:]+\.json$/i.test(file)) continue;
      try {
        const doc = await json(path.join(banks, file)),
          rows = Array.isArray(doc) ? doc : doc?.questions;
        if (!Array.isArray(rows)) throw Error("Missing questions");
        const questions = rows.filter(
          (q) => q && typeof q === "object" && !Array.isArray(q),
        );
        for (const q of questions) {
          // Only repair the known v1 transcription. Leave later bank revisions untouched.
          if(file==='paper-2026.json' && q.id==='408-2026-42' && q.revision===1 && q.analysisMd?.includes?.('Pk<Pi<Pj')){
            const explanation='第一串不可行。弹出 6 后，5 挡在 4 上面。第二串可行，前缀 2、3、1 清空栈，随后 5、6、7 依次进出，再弹 4，最后 9、8。\n若 i<j<k 且 Pi>Pk>Pj（312），在 Pi 弹出时，较小的 Pk、Pj 已入栈且都未弹出，Pk 压着 Pj，因此不能先出 Pj。反例 2、3、1 本身合法。\nn=4 以 2 起头可得 2134、2143、2314、2341、2431，共 5 个。以 1 起头等价于剩余 n−1 个数；以 2 起头时栈里已有 1，恰如剩下有序输入 1、3、…、n 的首次压栈刚完成，1 随时可以按规则弹出。两者各有 M 种。按首次回到空栈的位置分解得 Catalan 递推，Cₖ=组合数 C(2k,k)/(k+1)，故总数是 (4k−2)M/(k+1)。'
            q.analysisMd=explanation
            q.acceptedSolutions=[{id:'stack-312',title:'模拟与出栈约束',equivalenceRule:'识别 Pi > Pk > Pj，说明遮挡关系，并证明两类首项计数及总数。',codeOrSteps:explanation}]
          }
          data.questions.push(q)
        }
        data.bankFiles.push({ file, count: questions.length });
      } catch (e) {
        report(file, e);
      }
    }
  } catch (e) {
    report(banks, e);
  }
  const mocks = path.join(base, "mocks");
  try {
    await safe(mocks, true);
    for (const file of (await readdir(mocks)).sort()) {
      if (!/^[^/\\:]+\.json$/i.test(file)) continue;
      try {
        const doc = await json(path.join(mocks, file));
        if (doc && typeof doc === "object" && !Array.isArray(doc) && Array.isArray(doc.items)) {
          data.mockPapers.push({ ...doc, _file: file });
        }
      } catch (e) {
        report(file, e);
      }
    }
  } catch (e) {
    report(mocks, e);
  }
  for (const [file, key] of [
    ["gap-inventory-2024-2027.json", "gapInventory"],
    ["conflict-ledger-samples.json", "conflicts"],
  ]) {
    try {
      const doc = await json(path.join(base, file));
      if (key === "gapInventory" || Array.isArray(doc)) data[key] = doc;
    } catch (e) {
      report(file, e);
    }
  }
  return data;
}
