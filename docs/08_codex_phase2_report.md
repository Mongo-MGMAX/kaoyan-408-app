# 第二轮桌面工程验证报告

2026-12-22 · Codex · Windows 10 x64 · Electron 45.8.2

## 验收结论

在 D:\kaoyan-408-app\desktop 实跑 npm.cmd run verify，退出码 0。未修改 ui-studio 或 content。正在运行的旧窗口需完整退出并重新启动，页面重载无法更新主进程。

| 阶段 | 实测 |
|---|---|
| npm.cmd run check | TypeScript 契约及 preload 检查通过 |
| npm.cmd run validate | AVL、TCP、MUX 全部 PASS |
| npm.cmd test | 14 项通过，失败 0，跳过 0。含第一周 8 项回归和本轮 6 项新增 |
| npm.cmd run smoke | SQLite IPC true，Lab IPC true，原生菜单实测为 文件/编辑/视图/窗口/帮助 |

隐藏窗口通过真实 preload 调用了三项新增接口，执行 JavaScript 输出 408。菜单验证覆盖五个顶层标签，未人工逐项点击或验证并行开发中的 React 界面。Node 仍打印 SQLite 实验性 API 提示。测试日志中的 c.json、link.json 为故意损坏和硬链接的临时样例，均按预期跳过。

## 桌面与界面交接

- [main.cjs](../desktop/main.cjs) 使用原生 Menu，按任务单提供导入、刷新、退出、六项编辑、六项视图、窗口操作和关于。导入与 UI 共用签名包导入流程。刷新只重新扫描数据，不重新加载页面。
- [ui-bridge.ts](../contracts/ui-bridge.ts) 与 [preload.cjs](../desktop/preload.cjs) 提供 detectToolchains、runCode、loadContentBanks。主进程核对窗口、顶层 frame、URL 和参数个数，仅 runCode 接收一个校验后的请求对象。浏览器 Mock 明示无法本地编译。
- React 首次挂载调用 window.study408?.loadContentBanks()。原生菜单刷新使用 window.study408?.onBanksRefresh?.(applyBanks)，参数为最新完整扫描结果，卸载时调用返回的取消订阅函数。更新时替换本地来源集合，避免重复追加。未订阅时菜单不会自动改变 React 状态。
- [banks.mjs](../desktop/banks.mjs) 的 IPC 入口固定读取 content/banks/*.json 和 content 根目录两份指定台账。支持题目数组或带 questions 的对象，兼容 UTF-8 BOM，拒绝链接、非普通文件和超过 16 MiB 的单文件。损坏文件单独记录并跳过。已修复 Windows 临时目录短路径误拒问题。
- 实测快照读取 paper-2024.json 共 22 条、缺口清单和 3 条冲突记录。内容仍在写入，扫描数量不代表真题已核验或四年已齐。原始 JSON 与签名包分开处理，UI 需保留来源和复核状态，不自动运行题库中的代码。

## 编译器验证与边界

[compiler.mjs](../desktop/compiler.mjs) 实测 GCC/G++ 16.2.0、Python 3.14.10、Node v24.11.1。另用仅含 System32 的 PATH 启动测试，仍找到 C:\msys64\ucrt64\bin\g++.exe，成功运行并输出 408。

- C11 从 stdin 读取 204，输出 408。C 语法错误定位到第 2 行和有效列。C++17 和 Python 均输出 408。JS 超量输出截断为 262144 字节。
- JS 死循环设置 1200 ms 后强制终止，确认临时目录已清理。编译和运行共享默认 5000 ms、最高 10000 ms 的时间预算，进程终止及清理会增加少量实际耗时。
- 源码上限 128 KiB，stdin 上限 1 MiB，stdout 与 stderr 合计上限 256 KiB，可用 truncated 显示截断提示。并发最多 4 个执行请求。spawn 使用参数数组且禁用 shell，Windows 超时调用 taskkill /T /F。
- **只运行可信代码。** 临时目录和超时限制不提供操作系统级沙箱。程序继承当前用户的文件和网络访问权限，未限制内存或磁盘配额。请由用户主动触发执行，勿自动执行陌生题库脚本。

复验时在 desktop 运行 npm.cmd run verify。启动桌面运行 npm.cmd start，开发联调运行 npm.cmd run studio。
