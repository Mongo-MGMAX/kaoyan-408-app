# 408 考试题库｜由 GPT（Codex）和反重力（Antigravity）搭配豆包共同生成

**纯个人版，禁止商用。** 仅供个人学习、练习和自测使用。

面向计算机考研 408 的 Windows 桌面学习工具，覆盖数据结构、计算机组成原理、操作系统和计算机网络。

## 学习内容

- **四科专项**　收录 1,840 道原创专项题，支持答后看解析。
- **终极 GPT 计划**　102 道单选和 18 道综合题。单选自动判卷，综合题对照参考解答逐问自评。首轮满分后间隔 24 小时做变式复测。
- **模拟考试**　5 套原创模拟卷，搭配错题复习与学习计划。
- **代码与实验**　C / C++ 编程、代码跟踪和可交互的分步演示。

## 在 Windows 上运行

准备 Node.js 24、npm 和 PowerShell。在仓库根目录依次运行以下命令。

```powershell
Set-Location ui-studio
npm.cmd ci
npm.cmd run build
Set-Location ../desktop
npm.cmd ci
npm.cmd start
```

代码练习需要 GCC 和 G++，跟踪功能还需要 GDB。可使用 MSYS2 UCRT64 工具链。代码在本机运行，请只运行自己信任的代码。

## 内容边界

本仓库保留本地导入功能，不附带个人离线真题包、原始采集资料或个人答题记录。如有可使用的本地题包，可将符合项目结构的 paper-年份.json 放入 content/banks 后重新启动。题目中标示的参考年份和题号用于说明模拟题考点。

AI 生成的题目和解析可能有误，遇到争议请核对教材。训练成绩仅供复习参考。

## 验证

在 ui-studio 中运行 node src/ultimate/verifyPapers.mjs 校验仿真题库，在 desktop 中运行 npm.cmd run verify 检查桌面端。完整测试需安装上述工具链。

## 使用声明

本项目由 GPT（Codex）、反重力（Antigravity）和豆包协作生成，采用个人非商业使用条款。禁止出售、付费分发、商业培训使用及其他商业用途。第三方组件遵循各自许可。详见 [LICENSE](LICENSE)。
