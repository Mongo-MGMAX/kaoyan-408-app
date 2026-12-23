// Run with Electron from the ui-studio directory after npm run build.
const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("node:path"),
  assert = require("node:assert/strict");
app
  .whenReady()
  .then(async () => {
    const { traceCode } = await import("../../../desktop/trace.mjs");
    const { runCode } = await import("../../../desktop/compiler.mjs");
    const w = new BrowserWindow({
      show: false,
      width: 1100,
      height: 740,
      webPreferences: {
        partition: "course-test",
        preload: path.resolve("../desktop/preload.cjs"),
        sandbox: true,
        contextIsolation: true,
      },
    });
    const wc = w.webContents;
    ipcMain.handle("408:traceCode", (_, req) => traceCode(req));
    ipcMain.handle("408:runCode", (_, req) => runCode(req));
    ipcMain.handle("408:detectToolchains", () => []);
    ipcMain.handle("408:status", () => []);
    ipcMain.handle("408:loadContentBanks", () => ({
      bankFiles: [],
      questions: [],
      conflicts: [],
      gapInventory: null,
    }));
    const js = (x) => wc.executeJavaScript(x);
    const wait = (ms = 175) => new Promise((r) => setTimeout(r, ms));
    async function enter() {
      await w.loadFile(path.resolve("dist/index.html"));
      await wait();
      await js("document.querySelector('[title*=代码练习]').click()");
      await wait();
    }
    const press = async (key, keyCode) => {
      await js(
        "document.querySelector('.cm-content').dispatchEvent(new KeyboardEvent('keydown',{key:" +
          JSON.stringify(key) +
          ",keyCode:" +
          keyCode +
          ",bubbles:true,cancelable:true}))",
      );
      await wait(80);
    };
    const focus = async () => {
      await js("document.querySelector('.cm-content').focus()");
      await wait(50);
    };
    const menu = () =>
      js("document.querySelector('.cm-tooltip-autocomplete')?.textContent||''");
    await enter();
    const unitCount = await js("document.querySelectorAll('.practice-picker option').length");
    assert(unitCount >= 52, "Expected >= 52 units, got " + unitCount);
    const totalEx = unitCount * 5;
    await js("document.querySelector('.ide-actions .btn-secondary').click()");
    for (
      let i = 0;
      i < 60 &&
      !(await js("localStorage.getItem('408.done').includes('c-start')"));
      i++
    )
      await wait();
    assert(await js("localStorage.getItem('408.done').includes('c-start')"));
    await enter();
    assert(
      await js(
        `document.querySelector('.learn-steps').innerText.includes('1/${totalEx}')`,
      ),
    );
    await focus();
    await wc.insertText("int");
    await wait(320);
    console.log("int", await menu());
    assert.match(await menu(), /主|程序/);
    await press("Enter", 13);
    const code = () => js("document.querySelector('.cm-content').innerText");
    assert.match(await code(), /int main\(void\)/);
    await wc.insertText("for");
    await wait(260);
    console.log("for", await menu());
    assert.match(await menu(), /循环/);
    await press("Enter", 13);
    await wc.insertText("42");
    await wait();
    assert.match(await code(), /i < 42/);
    await press("Tab", 9);
    await wc.insertText("break;");
    await wait();
    assert.match(await code(), /\+\+i\) \{\s*break;/);
    await js("document.querySelector('.practice-settings button').click()");
    await wait();
    await focus();
    await wc.insertText("while");
    await wait(260);
    assert.equal(await menu(), "");
    await js("document.querySelector('.practice-settings button').click()");
    await wait();
    const pick = async (id) => {
      await js(
        "var picker=document.querySelector('.practice-picker');picker.value='" +
          id +
          "';picker.dispatchEvent(new Event('change',{bubbles:true}))",
      );
      await wait();
      await focus();
    };
    await pick("cpp-stack");
    const click = async (s, i = 0) => {
      await js(
        "document.querySelectorAll(" +
          JSON.stringify(s) +
          ")[" +
          i +
          "].click()",
      );
      await wait(150);
    };
    assert.equal(
      await js("document.querySelectorAll('.unit-nums button').length"),
      5,
    );
    await click(".unit-nums button", 1);
    assert.match(await code(), /s.pop/);
    await focus();
    await wc.insertText("// demo draft\n");
    await wait();
    await click(".unit-nums button", 2);
    assert.match(await code(), /while/);
    await click(".unit-nums button", 1);
    assert.match(await code(), /demo draft/);
    await click(".unit-nums button", 0);
    await click(".unit-demo");
    for (
      let i = 0;
      i < 90 && !(await js("!!document.querySelector('.trace-controls')"));
      i++
    )
      await wait(190);
    assert(
      await js("!!document.querySelector('.trace-controls')"),
      await js("document.querySelector('.trace-pane')?.innerText"),
    );
    await click(".trace-controls button", 2);
    assert(await js("!!document.querySelector('.demo-current')"));
    await click(".trace-controls button", 0);
    await click(".trace-auto");
    assert.match(
      await js("document.querySelector('.trace-auto').innerText"),
      /暂停/,
    );
    await click(".trace-auto");
    await js(
      "const range=document.querySelector('.trace-pane input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(range,range.max);range.dispatchEvent(new Event('input',{bubbles:true}))",
    );
    await wait();
    assert.match(
      await js("document.querySelector('.trace-body').innerText"),
      /运行完成/,
    );
    await click(".trace-auto");
    await click(".unit-demo");
    assert(!(await js("document.querySelector('.demo-current')!==null")));
    await click(".unit-next");
    assert(await js("localStorage.getItem('408.last')==='cpp-stack::2'"));
    await click(".ide-actions .btn-secondary");
    for (
      let i = 0;
      i < 70 &&
      !(await js("localStorage.getItem('408.done').includes('cpp-stack::2')"));
      i++
    )
      await wait();
    await enter();
    assert(
      await js(
        "document.querySelector('.unit-nums button:nth-child(2)').getAttribute('aria-pressed')==='true'&&document.querySelector('.unit-bar').innerText.includes('1/5')",
      ),
    );
    console.log(
      "PASS unit switching, demo transport, line highlight, resume and progress",
    );
    await pick("cpp-ref");
    for (const word of [
      "int",
      "void",
      "for",
      "while",
      "if",
      "else",
      "struct",
      "typedef",
      "printf",
      "scanf",
      "malloc",
      "free",
      "return",
      "vector",
      "string",
      "stack",
      "queue",
      "priority_queue",
      "cin",
      "cout",
      "sort",
      "#include",
    ]) {
      await js("document.execCommand('selectAll')");
      await wc.insertText(" ");
      await wait(100);
      await wc.insertText(word);
      await wait(330);
      assert(
        (await menu()).includes(word),
        "Missing completion for " + word + ": " + (await menu()),
      );
    }
    console.log("PASS 22 trigger words");
    console.log("PASS int, Enter, for, Tab, toggle, progress after reload");
    app.exit();
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
