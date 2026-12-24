# 第 1 周三方联合打样验收汇总（D:\kaoyan-408-app）

> 完成时间：2026-12-22  
> 参与方：Antigravity（UI 设计与前端交互台）· Codex（契约 v0.2、Electron 壳、SQLite 与三层动画引擎）· 豆包（2024–2027 实测盘点、多源冲突台账与三打样脚本）

## 一、三方实际交付清单与实测验证结果

### 1. Antigravity — `D:\kaoyan-408-app\ui-studio\`
- **交付物**：React 18 + TypeScript + Vite 高保真可交互桌面 UI（「精装理科图鉴 × 交互实验台」视觉系统，含 `tokens.css` 语义化浅/深双主题与四科色形编码、`FigureStage` 三图族交互 SVG 舞台、`LessonPlayer` 保状态双轨切换与步骤触发比喻边界警示卡、`PaperView` 模考防泄题与离线 KaTeX 公式、`ReviewUpdateView` + 2027 修订三列重评抽屉，已直连 Codex 的 `window.study408` Electron 沙箱 IPC）。
- **验证结果**：`tsc -b && vite build` 零错误通过（2.31s，离线 KaTeX 字体完整打包）；已在 Codex 的 **Electron 45.8.2** 真实桌面窗口中成功启动并完成实机截图走查。

### 2. Codex — `D:\kaoyan-408-app\contracts\` & `D:\kaoyan-408-app\desktop\`
- **交付物**：4 份 Draft 2020-12 JSON Schema、`operator-registry.v0.2.json`（四族算子）、`svg-anchor-spec.md`、`ui-bridge.ts`、Electron 45.8.2 安全桌面壳（sandbox + contextIsolation + 严格 CSP + `utilityProcess` SQLite）、Ed25519 签名本地包 CLI（`pack.mjs`）、三层动画引擎（`player.mjs` / `domain.mjs`）与校验器（`validate.mjs`）。
- **验证结果**：`npm.cmd run verify` 全绿（退出码 0）：`tsc` 通过、`validate` 三例通过、Node 自动化测试 **8/8 通过**、Electron 隐藏窗口烟测输出 `Electron 45.8.2 SQLite IPC true`。

### 3. 豆包 — `D:\kaoyan-408-app\content\`
- **交付物**：
  - `content\gap-inventory-2024-2027.json`（20.9 KB）：2024–2027 共 188 题位实盘盘点，**187/188 题位已捕获**（唯一缺口 `408-2027-47` 诚实标 `pending-capture`），建立 8 个独立源集群，标注 20 项已确认图/表资产与 7 项单源待交叉题位；
  - `content\conflict-ledger-samples.json`（8.3 KB）：3 例真实多源冲突台账（`408-2024-46`、`408-2024-47(3)`、`408-2026-17`），含真实 URL、抓取时间、`upstreamGroup` 聚类与等价解判定规则；
  - `content\scripts\`：3 份 5 步双轨教学脚本（`avl-delete-demo.json`、`tcp-loss-retransmit-demo.json`、`mux-datapath-highlight-demo.json`）。

## 二、交叉核验发现的 3 个联调小缺口（下阶段首日即清零）
1. **豆包脚本与 Codex 正式 Schema 对齐**：因两边并行产出，豆包脚本标注为 `0.2-draft-r1`，需做一层字段映射适配器将其转成 Codex 正式 `lesson` Schema 并过 `npm.cmd run validate -- lesson`。
2. **交叉复核纠错 1 处笔误**：`content\scripts\avl-delete-demo.json` 第 `s1` 步将初始树（根 4、左高 2、右高 1）的 `BF(4)` 误记为 `1-1=0`，应修正为 `2-1=+1`（`ui-studio` 内已采用正确值 `+1`）。
3. **2027 卷 P0 补抓与首个真包签名导入**：补抓 `408-2027-47` 与 2027 单选 13–37 题干，用 `desktop\pack.mjs` 签发第一份真实 `.408pack` 离线包并在 Electron 桌面 App 内完成一键导入与全卷刷题。
