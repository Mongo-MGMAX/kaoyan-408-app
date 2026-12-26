// Isolated Electron renderer: user records are never read or modified.
const { app, BrowserWindow, ipcMain } = require("electron");
const assert = require("node:assert/strict"),
  path = require("node:path");
app
  .whenReady()
  .then(async () => {
    const { runCode, loadContentBanks } =
      await import("../../../desktop/compiler.mjs");
    const { build } = require("esbuild");
    const r = await build({
      entryPoints: ["src/data/mock408.ts"],
      write: false,
      bundle: true,
      format: "esm",
    });
    const { paper } = await import(
      "data:text/javascript;base64," +
        Buffer.from(r.outputFiles[0].contents).toString("base64")
    );
    const w = new BrowserWindow({
      show: false,
      width: 1150,
      height: 820,
      webPreferences: {
        partition: "exam-test",
        backgroundThrottling: false,
        sandbox: true,
        contextIsolation: true,
        preload: path.resolve("../desktop/preload.cjs"),
      },
    });
    const wc = w.webContents;
    ipcMain.handle("408:status", () => []);
    ipcMain.handle("408:detectToolchains", () => []);
    ipcMain.handle("408:loadContentBanks", () => loadContentBanks());
    ipcMain.handle("408:runCode", (_, req) => runCode(req));
    const js = (x) => wc.executeJavaScript(x).catch((e) => {
      throw new Error("Failed in exam renderer: " + x.slice(0, 200), { cause: e });
    });
    const wait = (ms = 100) => new Promise((r) => setTimeout(r, ms));
    const click = async (s, i = 0) => {
      await js(
        "document.querySelectorAll(" +
          JSON.stringify(s) +
          ")[" +
          i +
          "].click()",
      );
      await wait();
    };
    const text = () => js("document.querySelector('.ex-room').innerText");
    const capture = async (n) => {
      if (process.env.EXAM_SHOTS) await wait(300);
      if (process.env.EXAM_SHOTS)
        require("fs").writeFileSync(
          path.join(process.env.EXAM_SHOTS, n + ".png"),
          (await wc.capturePage()).toPNG(),
        );
    };
    async function open() {
      await w.loadFile(path.resolve("dist/index.html"));
      await wait(250);
      await click("[title*=代码练习]");
      await click(".ex-entry");
    }
    await open();
    await wait(450);
    assert.match(await text(), /2021 年整理卷/);
    await click(".sprint .ex-main");
    await click(".sprint .ex-choice");
    assert.equal(
      await js("JSON.parse(localStorage.getItem('408.sprint.log')).length"),
      1,
    );
    await capture("home");
    await click(".ex-room header button", 1);
    assert.match(await text(), /逐题试做/);
    await click(".ex-room header button", 1);
    await click(".ex-hero button");
    assert.equal(
      await js("document.querySelectorAll('.ex-grid button').length"),
      47,
    );
    assert(!(await js("document.querySelector('.ex-answer')")));
    await click(".ex-choice", paper[0].key);
    await click(".ex-grid button", 40);
    await capture("code");
    await js("document.querySelector('.ex-editor .cm-content').focus()");
    await wait();
    await js(
      "document.querySelector('.ex-editor .cm-content').dispatchEvent(new KeyboardEvent('keydown',{key:'a',code:'KeyA',ctrlKey:true,keyCode:65,bubbles:true,cancelable:true}))",
    );
    await wait();
    await wc.insertText(paper[40].lab.solution);
    await wait(300);
    assert(
      await js(
        "JSON.parse(localStorage.getItem('408.exam.v1.full')).code.includes('p->data')",
      ),
    );
    await open();
    await click(".ex-hero button");
    assert(
      await js(
        "document.querySelector('.ex-editor').innerText.includes('p->data')",
      ),
    );
    await click(".ex-room header .ex-main");
    await click(".ex-confirm .ex-main");
    await click(".ex-results .ex-main");
    await js(
      "Array.from(document.querySelectorAll('.ex-question button')).find(b=>b.textContent.includes('实测')).click()",
    );
    for (
      let t = 0;
      t < 120 &&
      !(await js(
        "JSON.parse(localStorage.getItem('408.exam.v1.full')).runs?.length",
      ));
      t++
    )
      await wait(150);
    const runs = await js(
      "JSON.parse(localStorage.getItem('408.exam.v1.full')).runs",
    );
    assert.equal(runs.length, 6, runs[0]);
    assert(runs.every((s) => s.startsWith("✓")));
    for (let n = 0; n < 5; n++) {
      await js(
        "var el=document.querySelectorAll('.ex-mark select')[" +
          n +
          "];el.selectedIndex=el.options.length-1;el.dispatchEvent(new Event('change',{bubbles:true}))",
      );
      await wait(40);
    }
    await click(".ex-answer .ex-main");
    assert.match(await text(), /15 \/ 150/);
    assert.match(await text(), /至少 27 道单选/);
    await capture("results");
    await click(".ex-grid button", 0);
    assert.match(await text(), /换个条件/);
    await click(".ex-variation button");
    assert.match(await text(), /答对了|再推一步/);
    await click(".ex-room header button");
    const picks34 = Object.fromEntries(
      paper.slice(0, 34).map((q, i) => [i, q.key]),
    );
    await js(
      "var fullKey='408.exam.v1.full',fullAttempt=JSON.parse(localStorage.getItem(fullKey));fullAttempt.selected=" +
        JSON.stringify(picks34) +
        ";localStorage.setItem(fullKey,JSON.stringify(fullAttempt))",
    );
    await click(".ex-hero button");
    assert.match(await text(), /57 \/ 70 分即可达到 125/);
    assert.match(await text(), /125 分达标目标还差 44 分/);
    await click(".ex-room header button");
    assert.match(await text(), /81 . 150/);
    await js(
      "Array.from(document.querySelectorAll('.sprint button')).find(b=>b.textContent.startsWith('2021')).click()",
    );
    await wait();
    assert.equal(
      await js("document.querySelectorAll('.ex-grid button').length"),
      47,
    );
    await click(".ex-room header button");
    await js("Array.from(document.querySelectorAll('.ex-list button')).find(b=>b.textContent.includes('单链表')).click()");
    await wait();
    assert.match(await text(), /单链表/);
    await click(".ex-room header button");
    await js(
      "var k='408.exam.v1.x-list',a=JSON.parse(localStorage.getItem(k));a.end=Date.now()-1;localStorage.setItem(k,JSON.stringify(a))",
    );
    await js("Array.from(document.querySelectorAll('.ex-list button')).find(b=>b.textContent.includes('单链表')).click()");
    await wait();
    assert.match(await text(), /已交卷/);
    await click(".ex-results .ex-main");
    assert.equal(
      await js("document.querySelector('.ex-question textarea').readOnly"),
      true,
    );
    await click(".ex-answer button:last-child");
    assert.equal(
      await js("document.querySelector('.practice-picker').value"),
      "x-list",
    );
    console.log(
      "PASS exam entry, full 47, sample grading, draft recovery, 6 compiled cases, scores 15/150 and 81/150, 125+ threshold, variation, timeout, review link",
    );
    app.exit();
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
