# 408 理科图鉴 · 手机版

这里有两个入口，学习记录各自保存在本设备，不与桌面版同步。

## iPhone 工程

打开 ios/Study408.xcodeproj。应用使用 SwiftUI 和 WKWebView，从应用内的 Web 目录读取课程和题库。已经生成资源时，Mac 上无需 Node 便可打开工程。目标系统为 iOS 16 及以上，当前工程没有绑定开发团队。

1. 在 Mac 上用 Xcode 打开工程，选择 Study408 和 iPhone 模拟器，运行并确认首页可用。
2. 真机调试时，在 Xcode 登录自己的 Apple 账户，在 Signing & Capabilities 选择 Team，启用自动签名，并按需要更换唯一的 Bundle Identifier。连接或配对 iPhone，选择该设备并运行。
3. 用飞行模式冷启动，检查切题、收藏、模拟卷计时和本机试卷导入。再核对锁屏返回、浅深色和软键盘对输入区的遮挡。
4. 当前交付为未签名源码。Windows 只验证了网页内容和资源，不包含已签名的 IPA 或 TestFlight 版本。

[Apple 真机调试说明](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices)

## 独立网页 App

dist 是可部署的完整静态目录。仅在获授权的独立 HTTPS 站点提供这些文件，使用正确的 JS、JSON 和 Web Manifest 类型。SW 必须能直接访问同目录文件。首次安装时使用 Safari 打开该站，点分享、添加到主屏幕，如显示「作为网页 App 打开」请开启。再从主屏幕图标联网启动，等「我的」里显示「离线题库已就绪」。清理浏览器数据可能同时移除进度、草稿和导入的试卷。

[Apple 主屏幕安装说明](https://support.apple.com/zh-cn/guide/iphone/iphea86e5236/ios)

## 从项目更新

在完整仓库安装 ui-studio 的锁定依赖，再到 ui-studio/mobile 运行以下命令。使用 Node 24。独立下载的工程包内已包含本次生成的资源，重新提取桌面课程时才需完整仓库。

```text
node icons.mjs
node build.mjs
node verify.mjs
node icons.mjs --ios
node prepare-ios.mjs
```

## 学习范围

- 每日 10 题固定至本地日期变化，优先覆盖错题、关联考点和模拟卷中失分较多的科目。每科至少 1 题。
- 1,856 道专项、168 组 A/B 冲刺、6 套模拟卷、101 个实验、104 个代码单元共 520 题、24 道常考手写。手机代码练习提供读码与自查，真实编译评测留在桌面端。
- 从「我的」进入「本地试卷」，可导入自己有权使用的 2021 至 2027 年单年 paper-年份.json。试卷不随应用分发。未定稿或有争议的题目不计练习成绩。
- 模拟考试计时 180 分钟，切后台或关闭后时间继续走。重新打开时检查是否到期。单选自动计分，7 道综合题按评分点自评，全部评完后展示总分。只保留最近 30 次模拟卷记录。
