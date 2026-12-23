const {
  app,
  Menu,
  BrowserWindow,
  ipcMain,
  dialog,
  utilityProcess,
} = require("electron");
const path = require("node:path"),
  fs = require("node:fs"),
  { pathToFileURL } = require("node:url");
const smoke = process.argv.includes("--smoke");
if (smoke) app.commandLine.appendSwitch("disable-gpu-shader-disk-cache");
let worker;
app
  .whenReady()
  .then(async () => {
    const dir = app.getPath("userData");
    worker = utilityProcess.fork(path.join(__dirname, "worker.mjs"), [
      smoke ? ":memory:" : path.join(dir, "408.sqlite"),
      path.join(dir, "trusted.pem"),
    ]);
    const calls = new Map();
    let seq = 0;
    worker.on("message", ({ id, value, error }) => {
      const c = calls.get(id);
      if (!c) return;
      calls.delete(id);
      if (error) c.reject(Error(error));
      else c.resolve(value);
    });
    worker.on("exit", () => {
      for (const c of calls.values()) c.reject(Error("worker stopped"));
      calls.clear();
    });
    function request(file) {
      return new Promise((resolve, reject) => {
        calls.set(++seq, { resolve, reject });
        worker.postMessage({ id: seq, file });
      });
    }
    const win = new BrowserWindow({
      show: false,
      width: 1200,
      height: 800,
      webPreferences: {
        ...(smoke ? { partition: "408-smoke" } : {}),
        preload: path.join(__dirname, "preload.cjs"),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        webSecurity: true,
      },
    });
    const dev =
      !smoke && !app.isPackaged && process.argv.includes("--studio-dev");
    const dist = path.resolve(__dirname, "../ui-studio/dist/index.html");
    const url = dev
      ? "http://localhost:5178/"
      : pathToFileURL(
          !smoke && fs.existsSync(dist)
            ? dist
            : path.join(__dirname, "probe.html"),
        ).href;
    const wc = win.webContents;
    wc.setWindowOpenHandler(() => ({ action: "deny" }));
    wc.on("will-navigate", (e) => e.preventDefault());
    wc.session.setPermissionRequestHandler((_w, _p, cb) => cb(false));
    let csp =
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; frame-src 'none'; form-action 'none'; connect-src 'self'" +
      (dev ? " ws://localhost:5178" : "");
    if (dev)
      csp = csp.replace(
        "script-src 'self'",
        "script-src 'self' 'unsafe-inline'",
      );
    wc.session.webRequest.onHeadersReceived((d, cb) =>
      cb({
        responseHeaders: {
          ...d.responseHeaders,
          "Content-Security-Policy": [csp],
        },
      }),
    );

    const lab = await import("./compiler.mjs");
    app.on("before-quit", lab.stopRuns);
    let running = 0;
    async function choosePack() {
      const result = await dialog.showOpenDialog(win, {
        title: "导入本地题库包",
        properties: ["openFile"],
        filters: [{ name: "408 题库包", extensions: ["408pack"] }],
      });
      return result.canceled ? null : request(result.filePaths[0]);
    }
    const roles = (rows) => rows.map(([label, role]) => ({ label, role }));
    const menu = Menu.buildFromTemplate([
      {
        label: "文件",
        submenu: [
          {
            label: "导入本地题库包",
            click: async () => {
              try {
                const pack = await choosePack();
                if (pack)
                  await dialog.showMessageBox(win, {
                    message:
                      "已导入 " + pack.packId + " · 版本 " + pack.release,
                  });
              } catch (e) {
                dialog.showErrorBox("导入失败", e.message);
              }
            },
          },
          {
            label: "刷新本地题库",
            click: async () => {
              const banks = await lab.loadContentBanks();
              if (!wc.isDestroyed()) wc.send("408:banksRefresh", banks);
            },
          },
          { type: "separator" },
          { label: "退出", role: "quit" },
        ],
      },
      {
        label: "编辑",
        submenu: roles([
          ["撤销", "undo"],
          ["重做", "redo"],
          ["剪切", "cut"],
          ["复制", "copy"],
          ["粘贴", "paste"],
          ["全选", "selectAll"],
        ]),
      },
      {
        label: "视图",
        submenu: roles([
          ["重新加载", "reload"],
          ["放大", "zoomIn"],
          ["缩小", "zoomOut"],
          ["重置缩放", "resetZoom"],
          ["切换全屏", "togglefullscreen"],
          ["切换开发者工具", "toggleDevTools"],
        ]),
      },
      {
        label: "窗口",
        submenu: roles([
          ["最小化", "minimize"],
          ["关闭", "close"],
        ]),
      },
      {
        label: "帮助",
        submenu: [
          {
            label: "关于 408 理科图鉴",
            click: () =>
              dialog.showMessageBox(win, {
                title: "关于 408 理科图鉴",
                message: "408 理科图鉴",
                detail: "版本 " + app.getVersion() + " · 本地学习与代码实验室",
              }),
          },
        ],
      },
    ]);
    Menu.setApplicationMenu(menu);
    for (const name of [
      "status",
      "choosePack",
      "detectToolchains",
      "runCode",
      "traceCode",
      "loadContentBanks",
    ])
      ipcMain.handle("408:" + name, async (event, ...args) => {
        if (
          args.length !==
            (name === "runCode" || name === "traceCode" ? 1 : 0) ||
          event.sender !== wc ||
          event.senderFrame !== wc.mainFrame ||
          event.senderFrame.url.split("#")[0] !== url
        )
          throw Error("invalid sender");
        if (name === "status") return request();

        if (name === "choosePack") return choosePack();
        if (name === "loadContentBanks") return lab.loadContentBanks();
        if (name === "detectToolchains") return lab.detectToolchains();
        if (!lab.validRequest(args[0])) throw Error("Invalid code request");
        if (running >= 4) throw Error("Too many active runs");
        running++;
        try {
          if (name === "traceCode")
            return await (await import("./trace.mjs")).traceCode(args[0]);
          return await lab.runCode(args[0]);
        } finally {
          running--;
        }
      });
    await win.loadURL(url);
    if (smoke) {
      const ok = await wc.executeJavaScript(
        "window.study408.status().then(rows=>rows.length===0 && typeof require==='undefined' && typeof window.study408.choosePack==='function')",
      );
      console.log("Electron", process.versions.electron, "SQLite IPC", ok);

      const passed = await wc.executeJavaScript(`(async()=>{
 const api=window.study408
 const tools=await api.detectToolchains(),banks=await api.loadContentBanks()
 const result=await api.runCode({language:'c',code:'#include <stdio.h>\\nint main(void){puts("408");}',timeoutMs:10000})
 const demo=await api.traceCode({language:'c',code:'#include <stdio.h>\\nint main(void){\\nint x=2;\\nprintf("%d",x+1);\\nreturn 0;\\n}'})
 return demo.exit===0&&demo.output.trim()==='3'&&demo.frames.some(f=>f.vars.x==='2')&&tools.length===2&&Array.isArray(banks.questions)&&result.ok&&result.stdout.trim()==='408'
 })()`);
      const labels = Menu.getApplicationMenu()
        .items.map((i) => i.label)
        .join("/");
      console.log("Lab IPC + demo", passed, labels);
      app.exit(ok && passed && labels === "文件/编辑/视图/窗口/帮助" ? 0 : 1);
    } else win.show();
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
app.on("window-all-closed", () => app.quit());
app.on("before-quit", () => worker?.kill());
