// Run with Electron from ui-studio after npm run build. No persistent profile.
const { app, BrowserWindow, ipcMain } = require("electron");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { build } = require("esbuild");

app.whenReady().then(async () => {
  const { runCode, loadContentBanks } = await import("../../../desktop/compiler.mjs");
  const bundle = await build({
    entryPoints: ["src/data/handwrite.ts"], write: false, bundle: true, format: "esm",
  });
  const { handById } = await import(
    "data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64")
  );
  const w = new BrowserWindow({
    show: false, width: 1280, height: 820,
    webPreferences: {
      partition: "hand-test", preload: path.resolve("../desktop/preload.cjs"),
      sandbox: true, contextIsolation: true, backgroundThrottling: false,
    },
  });
  const wc = w.webContents;
  let runs = 0;
  ipcMain.handle("408:runCode", (_, req) => {
    ++runs;
    return runCode(req);
  });
  ipcMain.handle("408:status", () => []);
  ipcMain.handle("408:detectToolchains", () => []);
  ipcMain.handle("408:loadContentBanks", () => loadContentBanks());
  const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));
  const js = (s) => wc.executeJavaScript(s);
  const click = async (sel, i = 0) => {
    await js(`document.querySelectorAll('${sel}')[${i}].click()`);
    await wait();
  };
  const select = async (sel, value) => {
    await js(`(e => { e.value = '${value}'; e.dispatchEvent(new Event('change',{bubbles:true})); })(document.querySelector('${sel}'))`);
    await wait();
  };
  const until = async (expr) => {
    for (let i = 0; i < 150; ++i) {
      if (await js(expr)) return;
      await wait(100);
    }
    throw Error(expr + " timed out. " + await js("document.querySelector('.ide-main')?.innerText.slice(-1200)"));
  };
  const image = async (name) => {
    await wait(300);
    assert(await js("document.querySelector('.ide-main').scrollWidth <= document.querySelector('.ide-main').clientWidth + 1"));
    assert(await js("document.querySelector('.cm-editor').clientHeight >= 120"));
    if (process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS, name + ".png"), (await wc.capturePage()).toPNG());
  };
  const code = () => js("document.querySelector('.cm-content').innerText");
  const write = async (value) => {
    await js("document.querySelector('.cm-content').focus()");
    await wait(70);
    await js("document.querySelector('.cm-content').dispatchEvent(new KeyboardEvent('keydown',{key:'a',code:'KeyA',ctrlKey:true,keyCode:65,bubbles:true,cancelable:true}))");
    await wait(70);
    await wc.insertText(value);
    await wait();
    assert.equal((await code()).trim().replace(/\s+/g,""), value.trim().replace(/\s+/g,""));
  };
  const load = async (seed = false) => {
    await w.loadFile(path.resolve("dist/index.html"));
    await wait(320);
    if (seed) await js("localStorage.setItem('408.scratch.drafts',JSON.stringify({'ds-reverse':'// old draft'}))");
    await click('[title*=代码练习]');
    await until("!!document.querySelector('.hand-picker')");
  };
  await load(true);
  assert.equal(await js("document.querySelectorAll('.hand-picker optgroup option').length"), handById.size);
  await wait(850);
  await select(".practice-picker", "cn-u01");
  assert.match(await code(), /double bitRate/);
  assert.doesNotMatch(await code(), /log2|main\(|return/);
  await image("hand-channel");
  await select(".hand-picker", "ds-reverse");
  assert.match(await code(), /Node \*reverseList/);
  assert(await js("document.querySelector('.ide-actions .btn-secondary').disabled"));
  assert.equal(runs, 0);
  await js("Array.from(document.querySelectorAll('button')).find(b=>b.innerText.trim()==='深色').click()");
  w.setSize(1100, 740);
  await image("hand-reverse");
  const t = handById.get("ds-reverse");
  await write(t.starter.replace("// 在这里写算法", "return head;"));
  await click(".ide-actions .btn-secondary");
  await until("!!document.querySelector('.hand-retry')");
  await click(".hand-retry");
  assert.equal((await js("document.querySelector('.ide-stdin-area').value")).trim(), t.cases[0].stdin.trim());
  await write(t.solution);
  await click(".ide-actions .btn-primary");
  await until("!document.querySelector('.ide-actions .btn-primary').disabled");
  assert(!await js("document.querySelector('[role=dialog]')!==null"));
  await click(".ide-actions .btn-secondary");
  await until("!!document.querySelector('.hand-verdict')");
  assert.match(await js("document.querySelector('.hand-verdict').innerText"), /独立手写通过/);
  assert(await js("JSON.parse(localStorage.getItem('408.done.scratch')).includes('ds-reverse')"));
  await click(".hand-answer");
  assert.match(await js("document.querySelector('.hand-verdict').innerText"), /独立手写通过/);
  await click(".hand-answer");
  await select('[aria-label=编程语言]', "cpp");
  assert.doesNotMatch(await code(), /prev/);
  await select('[aria-label=编程语言]', "c");
  assert.match(await code(), /prev/);
  await load();
  assert.match(await code(), /prev/);
  await select(".hand-picker", "os-u15");
  await click(".hand-answer");
  assert.match(await js("document.querySelector('[role=dialog]').innerText"), /last/);
  assert.doesNotMatch(await code(), /last/);
  await click(".hand-answer");
  await js("document.querySelector('.hand-note summary').click()");
  await js("document.querySelector('.hand-note textarea').focus()");
  await wc.insertText("用时间戳记录最近访问");
  await wait();
  await load();
  assert.equal(await js("document.querySelector('.hand-note textarea').value"), "用时间戳记录最近访问");
  await write(handById.get("os-u15").solution);
  await click(".ide-actions .btn-secondary");
  await until("!!document.querySelector('.hand-verdict')");
  assert.match(await js("document.querySelector('.hand-verdict').innerText"), /参考练习通过/);
  assert(!await js("JSON.parse(localStorage.getItem('408.done.scratch')).includes('os-u15')"));
  await click(".hand-actions button", 1);
  assert(await js("!!document.querySelector('.learn-steps')"));
  await js("Array.from(document.querySelectorAll('.unit-bar button')).find(b=>b.textContent.includes('返回常考手写')).click()");
  await wait();
  assert.match(await code(), /last/);
  await js("window.confirm=()=>true;true");
  await click(".hand-actions button", 0);
  assert.doesNotMatch(await code(), /last/);
  assert(await js("document.querySelector('.hand-note textarea').value === '' && !document.querySelector('.hand-assist')"));
  await click(".hand-actions .unit-next");
  assert.match(await code(), /bitRate/);
  assert.equal(await js("JSON.parse(localStorage.getItem('408.scratch.drafts'))['ds-reverse']"), "// old draft");
  console.log("PASS hand picker, empty guard, failed case replay, independent/assisted judging, drafts, language switch, reload, original lesson and next task: " + runs + " runs");
  app.exit(0);
}).catch((err) => { console.error(err); app.exit(1); });
