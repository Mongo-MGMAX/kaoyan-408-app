// Hidden, non-persistent renderer. Never reads or replaces real learner progress.
const { app, BrowserWindow, ipcMain } = require("electron");
const assert = require("node:assert/strict"),
  path = require("node:path");
app
  .whenReady()
  .then(async () => {
    const { loadContentBanks } = await import("../../../desktop/compiler.mjs");
    const w = new BrowserWindow({
      show: false,
      width: 1350,
      height: 860,
      webPreferences: {
        partition: "ultimate-test",
        backgroundThrottling: false, offscreen: true,
        contextIsolation: true,
        sandbox: true,
        preload: path.resolve("../desktop/preload.cjs"),
      },
    });
    const wc = w.webContents;
    ipcMain.handle("408:status", () => []);
    ipcMain.handle("408:detectToolchains", () => []);
    ipcMain.handle("408:loadContentBanks", () => loadContentBanks());
    const js = (x) => wc.executeJavaScript(x);
    const wait = (n = 100) => new Promise((resolve) => setTimeout(resolve, n));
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
    async function open(legacy = true) {
      await w.loadFile(path.resolve("dist/index.html"));
      await wait(300);
      await click('[title="四科专项题库"]');
      for (let j=0;j<40 && !(await js('!!document.querySelector("article.question-sheet")'));j++) await wait();
      assert.ok(await js('!!document.querySelector("article.question-sheet")'));
      await click('[title="终极 GPT 计划"]');
      for (
        let i = 0;
        i < 40 && !(await js('!!document.querySelector(".ug article")'));
        i++
      )
        await wait();
      assert.ok(await js('!!document.querySelector(".ug article")'));
      if (legacy) await click(".legacy-go");
    }
    async function shot(name) {
      if (!process.env.SHOTS) return;
      await wait(450);
      require("node:fs").writeFileSync(
        path.join(process.env.SHOTS, name + ".png"),
        (await wc.capturePage()).toPNG(),
      );
    }
    const txt = () => js('document.querySelector(".ug").innerText');
    const type = async (s, v, i = 0) => {
      await js(
        '((el,v)=>{Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),"value").set.call(el,v);el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}))})(document.querySelectorAll(' +
          JSON.stringify(s) +
          ")[" +
          i +
          "]," +
          JSON.stringify(String(v)) +
          ")",
      );
      await wait(30);
    };
    const fill = async (a) => {
      for (const [i, n] of a.entries()) await type(".ug input", n, i);
      await type(".ug-proof textarea", "核对组内逐块访问次序及每次换出的脏位");
      await click(".ug-actions button");
    };
    const overflow = () =>
      js(
        '[...document.querySelectorAll(".ug,.ug-scroll,.ug article")].some(e=>e.scrollWidth>e.clientWidth+2)',
      );
    await open(false);
    const bundle = require("esbuild").buildSync({
      entryPoints: ["src/ultimate/papers.ts"],
      bundle: true,
      write: false,
      format: "cjs",
    });
    const { papers } = new Function(
      "var module={};" + bundle.outputFiles[0].text + ";return module.exports",
    )();
    assert.equal(
      await js('document.querySelectorAll(".ug-catalog button").length'),
      120,
    );
    assert.equal(
      await js('document.querySelector(".submit-paper").disabled'),
      true,
    );
    await shot("main408");
    await click(".paper-opt", (papers[0].forms[0].correct + 1) % 4);
    await open(false);
    assert.equal(
      await js('document.querySelectorAll(".paper-opt input:checked").length'),
      1,
    );
    await click(".submit-paper");
    assert.match(await txt(), /需要订正/);
    await type(".ug-result textarea", "符号扩展位数漏掉了");
    await click(".redo-paper");
    await click(".paper-opt", papers[0].forms[0].correct);
    await click(".submit-paper");
    assert.match(await txt(), /首轮通过/);
    await js(
      'const data408=JSON.parse(localStorage.getItem("408.ultimate.paper.v1"));data408.records["CO-01"].due-=86400001;localStorage.setItem("408.ultimate.paper.v1",JSON.stringify(data408));true',
    );
    await open(false);
    await click(".retest-paper");
    assert.equal(
      await js('document.querySelectorAll(".paper-opt input:checked").length'),
      0,
    );
    await click(".paper-opt", papers[0].forms[1].correct);
    await click(".submit-paper");
    assert.match(await txt(), /已掌握/);
    await type(".ug-filter select", "OS");
    await type(".ug-filter select", "big", 1);
    assert.equal(
      await js('document.querySelectorAll(".ug-catalog button").length'),
      5,
    );
    assert.match(await txt(), /印刷车间/);
    await shot("os408");
    for (let i = 0; i < 3; i++)
      await type(".paper-ask textarea", "同步、互斥和死锁条件" + i, i);
    await click(".submit-paper");
    assert.equal(
      await js('document.querySelector(".confirm-paper").disabled'),
      true,
    );
    for (let i = 0; i < 3; i++)
      await type(".paper-sol select", [2, 4, 2][i], i);
    await click(".confirm-paper");
    assert.match(await txt(), /8 \/ 8 分/);
    w.setSize(1060, 720);
    await wait(450);
    assert.equal(await overflow(), false);
    await click(".legacy-go");
    await click(".back-paper");
    assert.match(await txt(), /8 \/ 8 分/);
    w.setSize(1350, 860);
    console.log(
      "PASS simulation: draft, correction, 24h mastery, OS composite self-score, separate records",
    );
    await open();
    assert.equal(
      await js('document.querySelectorAll(".ug-catalog button").length'),
      30,
    );
    assert.equal(
      await js('document.querySelector(".ug-actions button").disabled'),
      true,
    );
    assert.equal(await overflow(), false);
    await shot("ultimate");
    await type(".ug input", 14);
    await click(".ug-tabs button", 1);
    await click(".ug-tabs button");
    assert.equal(await js('document.querySelector(".ug input").value'), "14");
    await fill([14, 2, 2]);
    assert.match(await txt(), /应为 4/);
    assert.ok(await js('document.querySelector(".ug input").readOnly'));
    await shot("wrong");
    await type(".ug-result textarea", "漏算了两次写回，命中时也要刷新次序");
    await click(".ug-result button");
    await fill([14, 4, 2]);
    await click(".ug-buttons button", 0);
    assert.match(await txt(), /第 2 次失误/);
    assert.equal(
      await js('document.querySelector(".ug-result textarea").value'),
      "",
    );
    await type(".ug-result textarea", "用第二种顺序再核对一次写命中");
    await click(".ug-result button");
    await fill([14, 4, 2]);
    await click(".ug-buttons button", 1);
    assert.match(await txt(), /开放变式复测/);
    assert.doesNotMatch(await txt(), /开始变式复测/);
    await open();
    assert.match(await txt(), /开放变式复测/);
    await js(
      'const rec=JSON.parse(localStorage.getItem("408.ultimate.v1"));rec.byId["CO-01"].due-=86400001;localStorage.setItem("408.ultimate.v1",JSON.stringify(rec));true',
    );
    await open();
    assert.match(await txt(), /开始变式复测/);
    await click(".ug-result .ug-primary");
    assert.equal(await js('document.querySelector(".ug input").value'), "");
    assert.doesNotMatch(await txt(), /缺失发生在/);
    await fill([15, 5, 2]);
    assert.ok((await txt()).includes("推导一致"), await txt());
    await click(".ug-buttons button", 1);
    await open();
    assert.match(await txt(), /变式复测通过/);
    await type(".ug-filter select", "OS");
    assert.equal(
      await js('document.querySelectorAll(".ug-catalog button").length'),
      9,
    );
    await click(".ug-catalog button", 3);
    await click(".ug-tabs button", 3);
    assert.match(await txt(), /OS-16/);
    w.setSize(1060, 720);
    await wait(250);
    assert.equal(await overflow(), false);
    await shot("narrow");
    console.log(
      "PASS • navigation, draft, wrong value, reasoning rejection, correction, persistence, 24 h gate, variant, mastery, filter, 2 window sizes",
    );
    app.exit(0);
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
