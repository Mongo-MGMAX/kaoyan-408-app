# 第 2 轮升级任务单（用户实机体验后的 3 项新增需求）

> 时间：2026-12-22  
> 项目根目录：`D:\kaoyan-408-app`

## 用户实机体验后的 3 项明确需求
1. **Electron 顶部原生菜单栏中文化**：将默认的 `File / Edit / View / Window` 改为标准中文菜单（`文件 / 编辑 / 视图 / 窗口 / 帮助`）。
2. **新增类 VS Code 代码编译器功能（用于学习数据结构与手写 408 算法大题）**：
   - 本机实测已安装真实编译器与运行时：
     - `C`：`C:\msys64\ucrt64\bin\gcc.exe`
     - `C++`：`C:\msys64\ucrt64\bin\g++.exe`
     - `Python`：`C:\msys64\ucrt64\bin\python.exe`
     - `JavaScript`：`C:\Program Files\nodejs\node.exe`
3. **大幅扩充题库，完整覆盖 2024–2027 历年真题与四科专项**：
   - 豆包正在 `D:\kaoyan-408-app\content\banks\` 产出 `paper-2024.json`、`paper-2025.json`、`paper-2026.json`、`paper-2027.json` 四年全卷 JSON；
   - 桌面端需要开放安全的本地题库加载 IPC，自动读取 `content\banks\*.json` + `gap-inventory-2024-2027.json` + `conflict-ledger-samples.json`，供 UI 实时展示与一键刷新！

## 三方分工契约（零文件冲突）
### Codex 主责（`D:\kaoyan-408-app\desktop\` & `D:\kaoyan-408-app\contracts\`）
1. **`desktop/main.cjs` 中文原生菜单**：使用 `Menu.buildFromTemplate` + `Menu.setApplicationMenu`，提供完整中文菜单：
   - **文件**：导入本地题库包 (.408pack)、刷新本地题库、退出
   - **编辑**：撤销、重做、剪切、复制、粘贴、全选
   - **视图**：重新加载、放大、缩小、重置缩放、切换全屏、切换开发者工具
   - **窗口**：最小化、关闭
   - **帮助**：关于 408 理科图鉴
2. **`desktop/compiler.mjs` 真实本地编译运行模块 + IPC**：
   - 暴露到 `window.study408`（同步更新 `preload.cjs`、`main.cjs`、`contracts/ui-bridge.ts`）：
     - `detectToolchains(): Promise<Array<{ language: 'c'|'cpp'|'python'|'javascript'; available: boolean; command: string; version: string }>>`
     - `runCode(req: { language: 'c'|'cpp'|'python'|'javascript'; code: string; stdin?: string; timeoutMs?: number }): Promise<{ ok: boolean; phase: 'compile'|'run'|'timeout'|'error'; stdout: string; stderr: string; exitCode: number | null; durationMs: number; compilerUsed: string; diagnostics: Array<{ line: number; col: number; severity: 'error'|'warning'; message: string }> }>`
     - `loadContentBanks(): Promise<{ questions: unknown[]; bankFiles: Array<{ file: string; count: number }>; gapInventory: unknown | null; conflicts: unknown[] }>`
   - 安全与健壮约束：
     - `runCode` 在独立临时目录编译执行，严格校验 `language` 白名单、`code` 长度上限（≤ 128 KB）、`timeoutMs` 上限（默认 5000ms，上限 10000ms），输出截断上限 256 KB，执行完毕自动清理临时目录；
     - `gcc` / `g++` 使用 `['-O2', '-Wall', '-Wextra', '-std=c11', ...]` / `-std=c++17`，用 `execFile` / `spawn`（绝不走 shell 字符串拼接防注入！），自动解析 GCC/G++ 的 `main.c:line:col: error|warning: msg` 诊断信息；
     - 在 Windows 上自动检测 `PATH` 以及 `C:\msys64\ucrt64\bin\gcc.exe` / `g++.exe` / `python.exe`（即便桌面启动进程 PATH 未含 `C:\msys64\ucrt64\bin` 也能自动找到并加入子进程 `PATH` 防止缺少 `libstdc++-6.dll` 等运行库报错！）；
     - `loadContentBanks` 仅允许读取 `path.resolve(__dirname, '../content')` 下的 `banks/*.json`、`gap-inventory-2024-2027.json`、`conflict-ledger-samples.json`，单个 JSON 解析失败跳过并记录，不崩溃。
3. **自动化测试**：在 `desktop/test.mjs` 新增真实 C 编译运行测试、C 语法错误行号诊断解析测试、死循环超时强杀测试与 `loadContentBanks` 测试，保证 `npm.cmd run verify` 全部通过。

### Antigravity 主责（`D:\kaoyan-408-app\ui-studio\`）
1. 新增类 VS Code 体验的 **数据结构代码实验室（CodeMirror 6 本地打包、支持 C/C++/Python/JS 语法高亮、行号、缩进、代码折叠、Ctrl+F 搜索、多标签页、编译错误波浪线诊断跳转、终端输出、Stdin 与 408 自动化评测用例）**，内置 2024–2027 历年 41 题与高频数据结构模板，支持从题库一键跳转编码练习。
2. 扩充内置题库基线至 48+ 题覆盖 2024–2027 四年与四大学科，并接入 `window.study408.loadContentBanks()` 实现豆包实盘全卷 JSON 的自动合并加载、题库搜索、筛选与「刷新本地题库」。

### 豆包主责（`D:\kaoyan-408-app\content\banks\`）
- 补齐并落盘 `paper-2024.json`、`paper-2025.json`、`paper-2026.json`、`paper-2027.json` 四年完整 408 真题题库。
