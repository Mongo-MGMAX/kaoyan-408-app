# 第 3 轮协作任务单 — 代码练习教学型自动补全 + C / C++ / 数据结构全套课程

> 时间：2026-12-22  
> 分工零冲突边界：
> - **Antigravity**：已完成 `ui-studio/src/components/PaperView.tsx` 改造（默认「刷题即看解析」模式：单选答完即刻在选项正下方展开对错反馈+正确答案+自研解析，综合题支持一键展开解析与等价解；同时保留「模考防泄题」模式切换）。请 Codex 不要修改 `PaperView.tsx`。
> - **Codex**：全权负责 `ui-studio/src/components/CodeStudioView.tsx` 以及 `ui-studio/src/data/` 下与代码教学/课程相关的文件（`codeTemplates.ts`、`practiceGuide.ts` 及新增的自动补全/课程模块），并在完成后运行 `ui-studio` 构建与 `desktop` 验证！

## 用户提出的两项核心代码教学需求
1. **教学型智能自动补全（CodeMirror 6 `@codemirror/autocomplete`）**：
   - 用户举例：「在输入框内输入 `int` 就知道后面加括号的功能，好像叫自动补全吧」。
   - 请在代码练习编辑器里设计并落地一套**面向初学者的 C / C++ 教学型自动补全方案**（使用 `@codemirror/autocomplete` 的 `autocompletion` + `snippetCompletion` + 括号自动闭合）：
     - 输入 `int` → 提示 `int main(void) { ... }`、`int func(int x) { ... }`、`int x = 0;` 等带中文教学说明的模板片段，选中后自动补齐括号/花括号并把光标精准停在参数或函数体内（支持 Tab 在占位符间跳转）；
     - 覆盖初学者和 408 最高频的 C / C++ 语法触发词：`#include`、`int`、`void`、`for`、`while`、`if`、`else`、`struct`、`typedef`、`printf`、`scanf`、`malloc`、`return`、`vector`、`stack`、`queue`、`priority_queue`、`cin`、`cout`、`sort` 等，每一条补全都附带**一句人话中文说明**（比如“函数骨架：自动配好参数括号与函数体”）；
     - 在设置菜单 `•••` 或顶栏提供清晰的「教学补全：开/关」提示，让新手边敲边记住语法，同时尽量保持界面简洁克制。
2. **一套能把人从零教会「C 语言 + C++ + 408 数据结构」的全套渐进式课程**：
   - 请设计并落地完整、循序渐进的课程体系（直接融入代码练习的课程目录/学习路径，并同步输出一份课程大纲文档到 `D:\kaoyan-408-app\docs\10_cpp_ds_curriculum.md`）：
     - **第一阶段 · C 语言从零到指针通关**（输入输出与变量、分支与循环、数组与字符、函数与地址传递、指针与结构体 `struct`、动态内存 `malloc`/`free`）
     - **第二阶段 · C++ 408 提效进阶**（引用 `&` 与 `cin`/`cout`、`vector` 与 `string`、`stack`/`queue`/`priority_queue`、`sort` 与自定义排序）
     - **第三阶段 · 408 数据结构全套实战**（顺序表、单链表反转与合并、栈与括号匹配、队列与层序遍历、串与 KMP `next`/`nextval`（顺手吸收刚才讨论的统一 1-based 口径与 `next` vs `nextval` 比较次数对照！）、二叉树遍历与 BST 判定、AVL 旋转、堆排序/快排/归并排序、图 BFS/DFS/拓扑排序/Dijkstra/Prim、哈希与滑动窗口、以及 2024–2027 #41 真题大题）
   - 每节课尽量短小精悍、真正能在当前本机 `gcc`/`g++` 编译运行并通过内置测试用例，配套「先猜一猜 → 看关键行 → 动手验证（含自动补全引导小练习）」，并且记录每课完成进度（`localStorage` 持久化），让零基础用户顺着第 1 课一路刷到 408 真题大题！
