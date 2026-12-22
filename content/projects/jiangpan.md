+++
title = "江畔 · 长江雨课堂助手"
date = 2026-12-22
weight = 5
tags = ["学习工具", "开发手记", "油猴脚本"]
category = "项目"
field = "浏览器脚本 · 个人工具"
headline = "江畔，少花额度的连播与练习"
description = "一份运行在 Edge 篡改猴里的单文件脚本。视频播完按目录连播不耗额度，文字练习先在本地读题去重和复用记忆，再把未知题交给 DeepSeek 或 Gemini。"
repo = "https://github.com/SpaceFlight999/jiangpan-changjiang-yuketang"
example = "https://github.com/SpaceFlight999/jiangpan-changjiang-yuketang/blob/main/docs/USER_MANUAL.md"
exampleLabel = "完整中文用户手册"
entryURL = "https://github.com/SpaceFlight999/jiangpan-changjiang-yuketang/releases/tag/v1.3.0"
entryLabel = "下载 v1.3.0 发布包"
plate = "jiangpan"
+++

## 先把能省的算在本地

给长江雨课堂网页版写这份脚本时，最先想清楚的不是接哪家模型，而是哪些事情根本不该花模型额度。视频一节节播完、展开后续章节、跳过锁定和已完成项，全是浏览器页面里的确定动作。

练习题也一样。截图喂给视觉模型既慢又容易丢掉公式原文；直接从已经渲染好的 DOM 读出题干、选项、上下标和 TeX 原文，先排除已作答、锁定和含图片或无法还原公式的题，再按规范化后的题干和选项合并重复项，最后查一遍本课保存过的摘要记忆。真正需要发出去的，只剩下这一页还没见过的文字题。

| 输入方式（十道自编样题，含两组重复） | 字符数 | `o200k_base` token | `cl100k_base` token | 相对整页 HTML（`o200k_base`） |
| --- | ---: | ---: | ---: | ---: |
| 整页 HTML | 13,716 | 3,729 | 3,792 | 100% |
| 逐题精简文本（每次重复说明） | 384 | 306 | 387 | 8.21% |
| 合并精简文本（未去重） | 353 | 271 | 337 | 7.27% |
| 江畔：去重后合并 | 298 | 228 | 284 | 6.11% |

记忆全部命中时，这一页的输入开销就是零。

## 真实课程里碰到的几个坑

照着官网公开前端资源写出初版之后，真正挂进课程页里还是踩了不少具体的坑。每一个修好之后，都补进了对应的 Edge 自动化回归用例。

- **从首页无刷新跳进课程，脚本没有执行。** 雨课堂从 `/web` 进课程走的是单页路由。把 `@match` 放宽到 `https://changjiang.yuketang.cn/*` 并接入 `window.onurlchange` 之后，不必再手动按 `F5`；登录页、考试页（`/exam/`、`/quiz/`）、直播和教师页仍然保持静默。
- **选了 2 倍速，播放器自己退回 1×。** 官网 `XtPlayer` 会在每次 `timeupdate` 和一秒定时器里按内部倍速变量覆盖 `video.playbackRate` 与 `video.muted`。直接改视频属性没有用，必须模拟移入并点击播放器官方的 `.xt_video_player_speed` 与 `.xt_video_player_volume` 控件。
- **勾了自动提交，却停在原地。** 公开组件源码里的提交按钮不是 `<button>`，而是一个在选项变动后异步移除禁用类的 `<div class="rain-btn">提交</div>`。补上对应选择器并短轮询等待按钮可用后，手动预填和 AI 自主答题都能正常触发提交与二次确认。
- **多选题连点丢项与「回答半对」。** Vue 2 的 `el-checkbox` 共享同一份数组 `v-model`，同步连点多个复选框会让后一次点击读到旧数组覆盖前一项。改成异步逐项点击并核对状态后稳住了；同时兼容了模型输出 `1多 A、B、C。` 之类宽松格式，以及雨课堂判错或「回答半对」后在保留旧勾选的情况下取消多余选项并换选重试。
- **旧版 Gemini 预设报 404，以及无题空小节卡住。** Google 对新账号停用了 `gemini-2.5-flash`，默认预设已改为 `gemini-3.8-flash`（也支持 `gemini-3.6-flash`、`gemini-3.5-flash-lite`）；另外部分知识点打开后会显示「暂无题目，请选择其它适合你的知识点」，现在会自动识别并快速跳过，答完一节也会自动展开折叠目录切往下一节待做自测或练习。

## 后台播放、准确率与隐私边界

新版学习空间（`/ai-workspace/`）把课程拖成独立且不最小化的 Edge 窗口、关闭站点休眠并勾选「静音播放」，就可以放在其他窗口后面连播。旧版 `/v2/web/` 播放器本身监听了失焦与 `visibilitychange`，脚本遵循浏览器规则，不去伪造可见性状态。

模型配置默认开启「深度思考提准确率」，附带当前课程章节名，要求模型先在 `<think>` 中核对否定词和多选细节，再把最终答案写进 `<ans>`（同时过滤 Gemini 原生 `thought` 分段）。需要极限省输出 token 时可以关掉。

所有源码和压缩包均**不包含任何 API Key、账号或 Cookie**。你在面板中填写的密钥只存在本机浏览器的篡改猴存储里；页面诊断只输出版本号、页面类型和控件数量；本课记忆按课程 ID 隔离保存题目 SHA-256 摘要和选项索引，最多 500 条，且只在未判错时写入。

## 安装与文档

- **Windows · Edge（篡改猴）**：下载 `changjiang-tampermonkey.zip`（不用解压），在篡改猴的「管理面板 → 实用工具 → 导入」直接导入安装或覆盖升级。完整分发包 `jiangpan-changjiang-v1.3.0-release.zip` 附带脚本、导入包和详细的[中文用户手册](https://github.com/SpaceFlight999/jiangpan-changjiang-yuketang/blob/main/docs/USER_MANUAL.md)。
- **iOS / iPadOS · Safari（Stay / Userscripts / Tampermonkey）**：单独提供适配版 `changjiang-ios-safari.user.js` 与 `jiangpan-ios-safari-v1.3.0.zip`，支持 `GM_*` 与异步 `GM.*` 接口、无扩展存储时降级 `localStorage`，默认收起为悬浮胶囊并避开安全区，输入框保持 `16px` 防自动放大，视频默认静音并补齐 `playsinline`。详情见 [iOS Safari 使用手册](https://github.com/SpaceFlight999/jiangpan-changjiang-yuketang/blob/main/docs/IOS_SAFARI_MANUAL.md)（可直接复制[直链安装](https://raw.githubusercontent.com/SpaceFlight999/jiangpan-changjiang-yuketang/main/changjiang-ios-safari.user.js)）。

发版前在 Microsoft Edge `159.0.4402.72` 上跑完了桌面版 **37 项** 与 iOS Safari 仿真 **5 项**自动化回归测试，并在隔离的 Edge 159 + Tampermonkey `5.5.1` 环境验证了 ZIP 直接导入、跨整页连播、内嵌练习预填及本课记忆命中，均 0 报错通过。iOS 真机锁屏与扩展授权仍需在手机/平板上实测确认。
