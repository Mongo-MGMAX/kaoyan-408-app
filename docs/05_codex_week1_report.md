# 第 1 周工程验证报告

2026-12-22 · Codex · D:\kaoyan-408-app

**独立打样通过，三方联合验收待联调。** 本次只写 contracts、desktop 和本报告。未修改 ui-studio 与 content。三个样例均为本地原创测试夹具，2027 是模拟题位年份，不代表真题或真实改判。

## 1. 复现与实测

Windows 10 专业版，Node v24.11.1 x64，npm 11.6.2，Electron 45.8.2。使用 npm 工作区与 package-lock.json。本机已安装依赖，重建时可先执行 npm.cmd ci，Electron 首次启动可能需联网获取运行时。

~~~powershell
Set-Location D:\kaoyan-408-app\desktop
npm.cmd run verify
~~~

最终实跑退出码 0，依次执行以下检查。

| 命令 | 结果 |
|---|---|
| npm.cmd run check | tsc 通过，覆盖共享契约和带 JSDoc 类型的 preload |
| npm.cmd run validate | PASS avl.json、tcp.json、mux.json |
| npm.cmd test | Node test 8/8 通过，失败 0，跳过 0 |
| npm.cmd run smoke | 隐藏 Electron 窗口实测输出 Electron 45.8.2 SQLite IPC true |

Node 端 node:sqlite 发出实验性 API 警告。文件数据库关闭重开后成绩与新卷可读。Electron 使用独立 utilityProcess 和内存库，验证沙箱页面不能直接 require、preload 可调用 status、SQLite 查询能返回。尚未验证打包安装器与物理断电。

## 2. 契约 v0.2 交接

[共享类型与适配器](../contracts/ui-bridge.ts) 定义 PaperView、QuestionView、FigureStage、LessonPlayer、ReviewView、UpdatePanel 的受控 Props 与 Intent。组件只接收展示数据，提交由控制器处理。题级徽标读 examYear、origin、reviewStatus 与 revision。三列依次绑定 chosen、oldAnswer、newAnswer，canRegrade 控制确认按钮。预测提问只返回显示字段，答案由播放器判断。

[算子注册表](../contracts/operator-registry.v0.2.json) 与 [SVG 锚点规范](../contracts/svg-anchor-spec.md) 已落盘。tree 3 个、graph 2 个、tcp 4 个、datapath-highlight 2 个。树以 BST 拓扑做旋转，回放完成检查 AVL 平衡。TCP 重传继承原始序号和长度，已丢失包禁止接收。MUX 只做选中锚点，不模拟电路。四份 JSON Schema 使用 Draft 2020-12，desktop/contracts.mjs 是生成源，修改协议须同步生成并复测。

豆包可直接参照 [AVL](../desktop/avl.json)、[TCP](../desktop/tcp.json)、[MUX](../desktop/mux.json)。lesson 是包含 question、knowledge、figure、animation 的对象。knowledge 为结构化 JSON，Markdown 作者稿需先转成对应字段。单文件校验命令如下，后两个命令中的路径替换为实际输入。

~~~powershell
npm.cmd run validate -- lesson avl.json tcp.json mux.json
npm.cmd run validate -- question <题目路径>
npm.cmd run validate -- figure <图形路径>
~~~

同样支持 animation、knowledge。单文件检查结构与本类型约束，lesson 额外核对引用版本和领域操作。预测答错 onWrong.next 固定 retry，可无限重试，不计分。答对 onCorrect.next 与当前步 next 一致。模式切换只改 Player.mode，保持帧、答题等待和反馈。步骤的 analogyBoundary 在故事模式当前帧显示，limit 与 formal 各一行。播放由界面定时调用 tick，减少动效时 transition 直接返回结束进度。

## 3. 通过的八项测试

1. AVL 删除 5，右旋后根为 2，3 成为 4 的左孩子，中序键集合保持正确。
2. TCP 发送、丢失、重传三步，复用序号 100 和长度 10，拒绝接收已丢包。
3. MUX 从 mux-alubsrc 切到 bus-w，验证 SVG 元素与锚点一致。

上述三项各自跑通 Ed25519 签包、导入、单选提交、预测连续答错 100 次、双轨切换、回退重放、合成答案变更与选项调序、数据库重开、三列对照以及确认追加重评。原分 2 保留，重评分 0，重复确认与旧版提交被拒绝。测试改判只在内存构造，不写回原题。

4. 篡改、旧发布号、事务中触发 SQLite ABORT、撤题与复活拒绝。失败后原活动版本和题目仍可读。
5. 同源转载无法满足独立来源数量，争议题成绩为空。
6. 非法 SVG 事件、缺锚点、未知操作、循环和错误旋转均拒绝。
7. 注册表与 Schema 参数一致，图选边拒绝无效引用。
8. 临时密钥运行签包 CLI，三例整包验签入库。测试结束清理临时密钥。

## 4. 桌面接入与本地包

npm.cmd start 优先读取 ../ui-studio/dist/index.html，缺失时使用本地导入探针。Vite 预览服务已启动时执行 npm.cmd run studio，地址按共享配置为 http://localhost:5178/。仅开发模式为 Vite React 刷新放行内联脚本。默认开启 sandbox、contextIsolation、CSP，关闭 nodeIntegration，限制导航、权限、窗口与 IPC 调用来源。真实桥仅开放 status 和 choosePack，浏览器预览用 mockBridge。作答与重评目前通过 Store 模块验证，尚未接入 React 页面。

[样包源文件](../desktop/sample-pack.json) 是整包快照。以下是本地签包操作示例，密钥仅首次生成，命令拒绝覆盖已有文件。私钥留在受保护的签包机目录，切勿随包分发。将可信公钥 trusted.pem 放入 Electron app.getPath('userData') 目录后重启，默认目录通常为 %APPDATA%\kaoyan-408-desktop。未配公钥时拒绝导入。测试没有给用户预置任何信任密钥。

~~~powershell
node pack.mjs init <私钥路径> <可信公钥路径>
node pack.mjs sign <私钥路径> sample-pack.json demo.408pack
~~~

包格式为 JSON 外层 body 字符串与 Base64 signature，签名覆盖 body 的 UTF-8 原始字节。最大 8 MiB，scope 仅 personal 或 friends-local。相同 packId 的 release 必须递增，修订题必须升 revision，移除题必须列入 withdrawn。事务失败自动撤销，主动纠错需签发更高版本。撤题保护按 packId 和题目 ID 生效。禁止将来源聚类计数视作事实核验或权利授权。

## 5. 联合退出条件

本轮完成工程侧独立验证。检查时 content/prototypes 尚无可供导入的联合样例。下一轮使用豆包实稿替换夹具，核对 UI 三列、键盘操作、缩放和步骤提示。当前包按每课一题一图组织，未实现整套模考中途跨版本继续提交、复杂综合题判分、真题完整性验收或发布安装包。旧版本提交会明确拒绝，历史复查依据提交时的答案快照。以上边界应在扩大录入前由三方确认。
