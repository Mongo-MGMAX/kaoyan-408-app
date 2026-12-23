// @ts-check
const { contextBridge, ipcRenderer } = require("electron");
/** @type {import('../contracts/ui-bridge').Bridge} */
const bridge = {
  detectToolchains: () => ipcRenderer.invoke("408:detectToolchains"),
  traceCode: (req) => ipcRenderer.invoke("408:traceCode", req),
  runCode: (req) => ipcRenderer.invoke("408:runCode", req),
  loadContentBanks: () => ipcRenderer.invoke("408:loadContentBanks"),
  onBanksRefresh(listener) {
    const handler = (
      /** @type {unknown} */ _event,
      /** @type {import('../contracts/ui-bridge').ContentBanks} */ banks,
    ) => listener(banks);
    ipcRenderer.on("408:banksRefresh", handler);
    return () => {
      ipcRenderer.removeListener("408:banksRefresh", handler);
    };
  },
  status: () => ipcRenderer.invoke("408:status"),
  choosePack: () => ipcRenderer.invoke("408:choosePack"),
};
contextBridge.exposeInMainWorld("study408", bridge);
