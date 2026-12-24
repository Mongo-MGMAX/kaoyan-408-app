# 题库落盘进度台账（豆包维护，勿被APP加载）

目标：D:\kaoyan-408-app\content\banks\paper-{2024,2025,2026,2027}.json，各47题。
规则：题干/选项/答案来自实抓来源；analysisMd 100%自研重写；图题在 stemText 附文字拓扑/表格；抓不到的题位 reviewStatus=pending 并写明缺失，绝不编造。
结构：单选 kind=single, points=2, options+correctOptionId；综合 kind=composite, acceptedSolutions[]。
学科映射：1-11 DS / 12-22 CO / 23-32 OS / 33-40 CN；综合按实际。
2026-17 disputed；2027 全卷 pending。
追加方式：文件以单独一行 "]" 结尾，用 Edit 将该行替换为 ",\n<新题对象>\n]"。

## 主源
- 2024: https://csgraduates.com/study_methods/408quiz/2024/ (全文) + https://bu.cnies.org/posts/graduate-entrance/408/real/2024-408/ (图题文字版/综合题) + xit.edu.cn PDF(综合题权威参照)
- 2025: https://csgraduates.com/study_methods/408quiz/2025/ + https://bu.cnies.org/posts/graduate-entrance/408/real/2025-408/
- 2026: https://bu.cnies.org/posts/graduate-entrance/408/real/2026-408/ + https://noobdream.com/Practice/exam_solution/46146/ + eze-root PDF(答案表)
- 2027: http://www.xdf.cn/94/202612/15578614.html (1-45) + https://kaoyan.xdf.cn/202612/15578615.html (46-47) + 王道答案表(微博图)

## 已确认图题数据（已抓到，写题直接用）
- 2024#4 邻接多重表边集: (0,1)(0,3)(1,3)(2,0)(3,2)(4,2)(4,3), 顶点0-4=a-e, 答案B(2,4)
- 2024#35 VLAN: VLAN1={H1 .91/00-3E-C2-39-12-B5, H2 .81/00-18-A2-3B-36-21, H3 .125/00-E5-78-4A-09-B2, H4 .12/00-35-6A-B1-4C-92}, VLAN2={H5 .251/00-1A-39-5B-E4-45}, VLAN3={H6 .129/00-08-6E-05-A7-82, H7 .190/00-51-48-C9-63-A3}, 网段192.168.3.x, 答案D
- 2024#47 拓扑: AS1(RIP)含R11-R16: R11-R12-R13上排, R14-R15-R16下排, 竖边R11-R14,R12-R15,R13-R16, 斜边R15-R13; R14接210.2.3.0/24, R16接210.2.4.0/24; R22(AS2)-R11, R33(AS3)-R12, R44(AS4)-R13; 外部网136.5.16.0/20经AS2/3/4可达
- 2026#36 VLAN: 24口交换机上排13-24下排1-12; VLAN1={13-19,1-7}, VLAN2={20-24,8-12}; H1(MAC..01)@13, H2(..02)@2, H3(..03)@5, H4(..04)@8, H5(..05)@9, H6(..06)@12; MAC前缀00-1A-2B-3C-4D; 答案B(F1,F3)
- 2026#37 拓扑: R1接口S0-Internet,S1-R2(费用2),S2-R3(6),S3-R4(3),S4-主机199.10.21.125/32; R2-R3(5); R2接199.10.20.0/27, R3接199.10.20.32/27, R4接199.10.20.64/26与199.10.20.128/25; t1时R1-R2断; 答案B
- 2026#28 位段: 保留25+一级9+二级9+三级9+页内12, 答案C(256K)
- 2027#4 Dijkstra图: 顶点0-5; 边0→1(10),0→5(8),5→1(4),1→2(3),5→2(7),5→4(6),2→4(3),2→3(10),4→3(9); 答案B(0,1,-1,5,0)
- 2027#8 AVL: 根38, 左30(右35), 右70(左58(56,66),右80); 删35; 答案C(58)
- 2027#38 TCP时序: 甲→乙 SYN=1,seq=1000; 乙→甲 SYN=1,ACK=1,seq=2000; 甲→乙 ACK=1,seq=x,数据0B; 甲→乙 数据200B; 乙→甲 ACK=1,seq=y,数据100B; 答案C(x=1001,y=1001)
- 2027#42 Prim图: 顶点0-6; 边(0,1)4,(0,6)8,(0,5)5,(1,6)4,(1,2)?,(2,6)7,(2,3)7,(6,3)3,(6,5)9,(6,4)10,(5,4)4,(4,3)9; 上边(1,2)权值待核
- 2027#43 页表: 虚页号20020H-20027H 存在位1,1,0,1,0,0,0,1

## 进度（2026-12-22 全部完成，ConvertFrom-Json 校验通过）
- [x] AVL脚本s1笔误已修正(BF=+1)
- [x] paper-2024.json: 47/47（主源 csgraduates 全文）
- [x] paper-2025.json: 47/47（csgraduates+noobdream+bu+eze-root 交叉）
- [x] paper-2026.json: 47/47（bu+noobdream+eze-root；#17 disputed）
- [x] paper-2027.json: 47/47（新东方完整版21页图片廊 crawl_only 抓齐；全卷 pending；#4/#32/#36/#38 含 disputeNote）
- 2027 主源升级：http://www.xdf.cn/1001/202612/15585885.html（_2…_21 分页，每页A4图含题干+选项+答案+解析）
- 待复核：2027#4(Dijkstra B vs 推演C)、#32(新东方C vs 王道C*)、#36(新东方A vs 王道D)、#38(乙ISN图读1000/2000不一致)

## 扩充卷（2023/2022/2021，新契约，2026-12-22 完成）
新契约：origin=real_exam、reviewStatus=reviewed、rightsStatus=user_local_only；47题每题必含 analysisMd（综合题也要），综合另带 acceptedSolutions。
- [x] paper-2023.json: 47/47 校验通过（csgraduates+bu；#38 NAT 按 bu 公网版 195.123.0.x 收录并在解析注明冲突；综合分值 13/10/12/11/7/8/9）
- [x] paper-2022.json: 47/47 校验通过（csgraduates+bu+eze-root原卷PDF；#26 银行家矩阵按原卷 P1尚需(1,2,3)/P2尚需(0,1,3)；#7 AOE d:2→4,e:3→4；#34 为200kHz/4幅值ASK/800kbps；综合分值 13/10/15/8/7/8/9）
- [x] paper-2021.json: 47/47 校验通过（csgraduates+bu；#7 拓扑边集按 bu 入度表还原；#8 Dijkstra 九边带权图；#34 差分曼彻斯特波形按半码元电平 HL HL LH HL LH LH LH HL 文字还原；#47 H1=.2/cc@4、H2=.3/dd@3；综合分值 15/8/15/8/7/8/9）
- 三卷统一校验：count=47、slots 1..47、composites=7、missing_analysis=0、comp_missing_solutions=0、单选4选项+correctOptionId 齐全、契约字段一致、总分150、学科映射正确。
- 主源：csgraduates.com/study_methods/408quiz/{2023,2022,2021}/；交叉 bu.cnies.org/.../{2023,2022,2021}-408/；2022 原卷 eze-root.github.io/408（2022-408-paper.pdf）。

## 配图+罗马数字组合+动态步骤（2026-12-24 完成）
- [x] chapter-visual-roman.json: 16 题（8 配图题 figure + 8 罗马数字组合题），每题带 dynamicSteps；origin=original、rightsStatus=original_cleared、reviewStatus=reviewed、examYear=0（专项）。校验 count=16 figure=8 roman=8 dynamicSteps=16 missing_analysis=0；学科 DS5/CO4/OS3/CN4。
- 配图题 figure.kind 覆盖 tree/graph/stack/bits/table/timeline；动态步骤用 highlight/focus/dim/added/removed/cellFocus/stage/bitFocus/itemCount 驱动。
- UI：uiBridge.ts 新增 figure/dynamicSteps 可选字段；新增 QuestionFigure.tsx（声明式 SVG 渲染器）与 DynamicStepsPanel.tsx（自动播放/暂停/上一步/下一步/进度点，无 dynamicSteps 时从 analysisMd 逐帧推导）；PaperView 右侧栏顶部+题下解析区各挂一个面板，题干下渲染真实配图；app.css 追加 .q-figure-*/.dyn-* 样式。模考未揭晓时 mute 防泄题。
- 构建：npm run build（tsc -b && vite build）通过，dist 已更新，Electron 生产加载生效。

## 左侧记忆位置栏（2026-12-24 完成）
- [x] 新增 data/progressMemory.ts（localStorage key=408.progressMemory.v1，按 scope 存 currentId/answers/drafts/revealed/slot/answered/total/updatedAt）+ components/MemoryPanel.tsx（左栏）。
- [x] PaperView 布局改三列 236px(记忆位置) / 1fr(题面) / 312px(答题卡+动态面板)；scope 切换自动恢复上次题位与作答；翻题/作答 250ms 防抖自动保存；左栏含当前进度条、「继续上次」跳转、各视图记忆点列表。
- [x] npm run build 通过，dist 更新；窄屏(<=960px)隐藏左栏保布局。

## 主动保存位置按钮（2026-12-24 完成）
- [x] progressMemory.ts 增加 store.manual（ManualMark：mode/year/subject/sourceScope/questionId/slot/title/savedAt）+ setManual/getManual/clearManual。
- [x] 题头新增「保存位置」按钮（Bookmark 图标，点击变绿「已保存位置」1.6s）：写 manual + 立即 writeScope 当前进度。
- [x] 左栏新增「手动保存点」卡片（题号/标题/视图/相对时间 + 跳到保存点 + 清除）。
- [x] 下次启动自动跳转：App 初始 route 取 getManual().mode；PaperView 以 resumeMark 初始化年份/学科/题位，boot 首挂载优先 manual 题位；跨 mode 由 onCrossModeResume 切 route 重挂载。
- [x] npm run build 通过，dist 更新（含 保存位置/手动保存点/跳到保存点）。

## 真题 tailored figure+dynamicSteps（2026-12-24 完成）
- [x] tools/gen-tailored-figures.mjs：为 2021–2027 七卷全部 40 单选/卷 附加 figure+dynamicSteps（共 280）。提取器：树文字描述/入栈序列/带权图(→权、v→v为x=n、u-v:w)/无权图(字母→、(i,j))/markdown表/掩码/seq-ack/补码/位串/数字序列；带校验门（树结点集==题干数字、单亲、n-1边、连通）。
- [x] dataDriven=31（图/表/栈/位串/掩码/时序与题干数字一一对应），canonical=249（概念题按考点关键词给真实 SVG 机制示意，caption 注明无具体数据）。composite 49 不动（走实验室 FigureStage）。
- [x] 抽查核对：2027#4 九条带权边、2027#8 树边、2022#26 银行家表、2024#4 七条无向边、2027#2 入栈序列 均与题干一致。
- [x] 七卷校验：count=47、single=40 全带 figure+dyn、comp=7、missAnalysis=0、points=150。
- 产物：banks/_tailored_figure_report.txt（逐题提取器标签）。