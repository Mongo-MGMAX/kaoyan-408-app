<div align="center">

<img src="docs/assets/hero-banner.jpg" alt="408 理科图鉴 · 交互实验台" width="100%" />

# 408 理科图鉴 · 计算机学科专业基础交互实验台

> **为了方便大家更快地理解原理、正面硬刚“出题老头”，作者决定干脆跟着 AI 们的脚步一起重学 408！**  
> ——把 2,185 道考研 408 真题与精题，变成「看得懂、调得动、记不掉」的桌面交互实验台 🚀  
> 🎬 **官方 1080p 中文配音宣传视频**：[点击观看 `docs/assets/kaoyan-408-promo.mp4`](docs/assets/kaoyan-408-promo.mp4)（含三 AI 联合打造缘起、题库难度与创新点、及 408 冲刺分数预测分析）

[![Questions](https://img.shields.io/badge/题库总量-2%2C185%20题-1b5fd6?style=flat-square)](#核心特性)
[![Interactive Engines](https://img.shields.io/badge/交互动画引擎-16%20套全覆盖-0d7a58?style=flat-square)](#16-套交互式动态推演引擎)
[![Ultimate Sprint](https://img.shields.io/badge/408%20综合冲刺与预测-168%20题%20%2F%20336%20变体-b55b09?style=flat-square)](#408-综合冲刺与预测与记忆抽测)
[![Stack](https://img.shields.io/badge/Electron%20%2B%20React%2018%20%2B%20TypeScript-5f3dc4?style=flat-square)](#快速开始)

</div>

---

## 为什么做「408 理科图鉴」？

每年 408 的“出题老头”总能换着花样整活：一会儿考 15 位分支补码，一会儿考分时操作系统演进史，一会儿又甩出低轨卫星和 NPU……光靠死背文字，考场上很容易被绕晕。

**既然单打独斗太费劲，不如跟着 AI 们的脚步一起把 408 拆透！**  
作者联手多位 AI 一起把 **数据结构、计算机组成原理、操作系统、计算机网络** 里最抽象的机制全部做成了能点、能拖、能单步播放的动态交互实验——
- 分支指令 15 位补码为什么是 `7FF7H`？拖动指令条数直接看二进制逐位变十六进制！
- 时钟中断发生时，哪些是 **CPU 硬件隐指令** 干的，哪些是 **软件服务程序** 干的？双泳道一眼分清！
- TCP 拥塞窗口、选择重传（SR）重复帧、五段流水线数据转发、两级页表自映射……全部一步步演给你看！

**408 理科图鉴** 是一款完全离线可运行的 Electron + React 桌面端学习工作台，集 **历年真题模考、四科随机专项题库、16 套全量交互式动态推演引擎、代码逐行执行追踪、408 综合冲刺与预测（168 题双变体 24h 复测）、记忆抽测考试模式** 于一体，陪你一起轻松拿捏出题老头！

---

## 16 套交互式动态推演引擎（2,185 题 100% 覆盖）

<div align="center">
  <img src="docs/assets/simulation-engines.jpg" alt="16 套交互式动态推演引擎" width="100%" />
</div>

作答或揭晓解析后自动解锁（**模考模式严格防剧透**），所有专业英文缩写（如 `EX/MEM`、`TLB`、`CPI`、`PTE`、`CIDR`、`SR`、`LRU` 等 100+ 术语）在解析区自动附带 **`（中文释义）`**：

| 科目 / 模块 | 动画引擎家族 | 覆盖题数 | 核心交互与可视化能力 |
| --- | --- | :---: | --- |
| **代码与算法** | `code-flow` | **112** | 代码逐行高亮单步执行 + 变量/指针实时监视器 + 数组/滑动窗口联动条 |
| **数据结构** | `ds-tree-heap` · `ds-graph` · `ds-sort-search` · `ds-linear-stack` | **445** | 二叉树遍历点亮、大根堆上浮交换滑块、折半查找点击目标、图边权松弛、排序趟次 |
| **计算机组成原理** | `co-isa-branch` · `co-bits-float` · `co-pipeline-cpu` · `co-cache-mem` | **637** | 分支相对寻址 15 位补码与 Hex 拆解、大小端与 IEEE 754 位段、五段流水线转发/阻塞甘特图、Cache 组相联与交叉编址 |
| **操作系统** | `os-sched-sync` · `os-vm-page` · `os-fs-disk` | **604** | 中断硬/软件职责双泳道、写时复制/微内核/分时 OS 演进、PV 信号量互斥锁、两级页表与页面置换、FAT/inode 与磁盘寻道 |
| **计算机网络** | `cn-protocol-seq` · `cn-ip-route` · `cn-frame-mac` · `cn-delay-bw` | **387** | 双端动态发包时序与 SR/GBN 滑动窗口、CIDR 前缀滑块与最长前缀路由匹配表、交换机/802.11 帧转发、低轨卫星流水时延 |

---

## 408 综合冲刺与预测 × 记忆抽测考试模式

<div align="center">
  <img src="docs/assets/memory-exam-mode.jpg" alt="记忆抽测与 24h 变式复测" width="100%" />
</div>

### 1. 「408 综合冲刺与预测」（168 题 / 336 个 A/B 版本）
- **双变体 24 小时抗遗忘复测**：每道题均配首测（Form A）与 24 小时后隔日变式复测（Form B），A/B/C/D 选项严格均衡分布（`36/36/35/35`），其中部分计算题另有独立求解器验算。
- **2027+ 新风向预测专项（新增 40 题 / 80 Form）**：紧扣技术演进史因果脉络（MULTICS→UNIX→MINIX→Linux、x86→MIPS→ARM→RISC-V、AVL→B树→红黑树→跳表、HTTP/1.0→3 QUIC）、NPU 异构计算、RISC-V 15 位 `imm`、低轨卫星链路、自映射两级页表等前沿考点。
- 完整修订与复核清单见 [docs/ultimate_gemini_audit_for_gpt.md](docs/ultimate_gemini_audit_for_gpt.md)。
- **代码综合应用** 新增 8 题，四科各 2 题。当前冲刺模块共 142 题单选、26 题综合。

### 2. 「记忆抽测 · 考试模式」
- 自动读取你在「历年 408 真题卷」与「四科专项题库」中的真实作答记忆，统计已答单选与历史错题；
- 支持 **历史错题优先抽测** + 随机附加 **3~10 道「408 综合冲刺与预测」加试题** + 四科纯随机混排 + 真实倒计时；
- 交卷后自动生成成绩单（总正确率 / 记忆题 vs 加试题对比 / 四科分项得分），支持一键「仅看错题复盘」。

### 3. 四科纯随机乱序 × 年份/科目两级分组答题卡
- 四科专项题库默认四科纯随机穿插，支持「记忆位置」面板一键 **`随机重来（打乱题序）`**；
- 右侧答题卡按 **年份（2027~2021 / 专项精题库）→ 四科** 两级折叠分组，每级均自带 **`随机`** 抽题按钮，告别 2,185 个题号平铺滚不到底。

### 4. 代码练习里的常考手写

在「代码练习」顶部选择 **常考手写**，按考点进入 24 道练习。保留原有 104 个单元，每单元 5 题。选中的 24 个单元首题默认打开函数骨架，点击「看原课」可回到原来的示例和演示。

1. 读题和输入格式，可以先写下解题思路和复杂度。系统提供数据结构、主函数和输入输出。
2. 自己写 C 或 C++ 函数。用「运行」检查当前输入，再用「评测」检查本题的 5 至 6 组用例。点失败用例可载入输入重试。
3. 看过参考解或原课后，本轮通过记为参考练习。选择「重新手写」可清空当前语言的草稿和思路，开启新一轮独立练习。

完整统计、验收范围和未完成事项见 [12 月 26 日进度记录](docs/13_codex_progress_20261226.md)。

---

## 项目结构

```text
kaoyan-408-app/
├── content/banks/              # 27 份本地题库 JSON（2021-2027 真题 + 四科专项，共 2,185 题，含逐题 demoSpec）
├── contracts/                  # 题目/图谱/动画 JSON Schema 契约
├── desktop/                    # Electron 桌面端主进程、本地 SQLite、C/C++ 本地编译运行与校验测试
├── ui-studio/                  # React 18 + TypeScript + Vite 前端工作台
│   └── src/
│       ├── components/demos/   # 16 套四科 + 代码流程交互动画引擎
│       ├── components/         # PaperView / MemoryExamView / MemoryPanel / DynamicStepsPanel
│       ├── ultimate/           # 408 综合冲刺与预测（168 题双变体 + 独立求解器 verifyPapers.mjs）
│       └── utils/              # termGlossary.ts（100+ 408 专业缩写中英对照自动标注）
├── scripts/                    # 题库 demoSpec 批量生成与校验脚本
└── docs/                       # 宣传配图（docs/assets/）与双模型核对修订文档
```

---

## 快速开始

```bash
# 1. 构建前端工作台（ui-studio/dist 已预构建，二次开发时执行）
cd ui-studio
npm install
npm run build

# 2. 启动 Electron 桌面端
cd ../desktop
npm install
npm start
```

### 运行全套自动化校验
```bash
# 冲刺题库 168 题 / 336 变体 + 独立数值验算
cd ui-studio
node src/ultimate/verify.mjs
node src/ultimate/verifyPapers.mjs

# 手写题参考实现、双语言用例和桌面交互（Windows）
node src/data/verifyHandwrite.mjs
npm run build
../desktop/node_modules/.bin/electron.cmd src/data/checkHandwrite.cjs

# 桌面端 TypeScript + Schema + 15 项集成/C11编译/全库加载测试
cd ../desktop
npm run check && npm run validate && npm test
```
