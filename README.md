# 花间尺素

一座以《紫罗兰永恒花园》为灵感的中文个人博客。首页从花坡上的港城全景起笔，向下依次展开项目和手记。用浏览器打开 `docs/index.html` 即可阅读已构建的网页。

## 用 Hugo 写作

本项目已使用 Hugo 0.164.0 构建。安装该版本后，在仓库根目录运行 `hugo server` 可预览修改。发布前运行 `hugo --cleanDestinationDir` 会更新 `docs/`，同时清理已删除或改名的旧页面。这个目录用于存放生成文件。[Hugo 官网](https://gohugo.io/)

- 每个作品在 `content/projects/` 中有一个 Markdown 文件。`title` 是名称，`date` 是整理日期，`weight` 决定向下浏览的顺序，`description` 是首页简介。项目的默认栏目为「项目」，可用 `category` 调整。`repo` 与 `example` 分别指向源码和访客可查阅的示例，`exampleLabel` 是示例链接的文字。新作品可以使用 `image` 和 `alt` 附图，也可以只用文字。
- 手记放在 `content/journal/`。日期使用 `YYYY-MM-DD`，`category` 是栏目，`tags` 是标签列表。`cover` 对应 `assets/images/` 中不含扩展名的 WebP 文件名。首页底部按日期列出手记，可以分栏筛选。作品和手记也会进入归档、全文搜索、发表日历和 RSS。开站短笺为示例文字。
- 首页作者自述在 `hugo.toml` 的 `params.authorIntro`，作者页的长文在 `content/about.md`。图集在 `data/gallery.json`，工具入口在 `data/resources.json`。图集和显影室共用同一份画目。
- 写作台自动在当前浏览器保存一份草稿，可导出带标题、日期和栏目的 Markdown 文件。要让作者从写作台直达 GitHub 编辑器，请在 `[params]` 填写 `repository`（仓库的完整 GitHub 地址）和 `branch`（默认 main）。
- 已分享过的文件名宜保留。项目和手记都有独立的 HTML 地址，站内链接适用于 GitHub Pages 项目子目录，也能从本地文件打开。

## 风邮航线

导航中的「小游戏」打开独立页面 `docs/airmail.html`，支持本地打开。游戏《风邮航线》使用 `content/airmail.md`、`layouts/airmail.html`、`static/airmail.css`、`static/airmail.js` 和 `static/airmail-puzzles.js`。委托、回信与同行手记为原创同人支线，封面与头像根据已有角色插画生成。存档以 `bloom:airmail:1` 为键保存在当前浏览器。游戏无需额外服务。

## 发布到 GitHub Pages

构建后将源码和 `docs/` 一同保存到目标仓库。在仓库 **Settings → Pages** 中选择 **Deploy from a branch**，选择 **main** 和 **/docs**。生成目录中随附 `.nojekyll`。[GitHub Pages 发布源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

RSS 和 XML 站点地图使用完整网址。配置预设为 `https://spaceflight999.github.io/`。如果仓库发布到子目录或自定义域名，把 `hugo.toml` 的 `baseURL` 改成实际网址后重新构建。

## 素材和动效

首页的天空、云、湖水、城镇和人物各成一层。人物使用四组透明动画帧。发尾、袖口和裙摆各有摆幅，手套与提箱留在固定位置。云经过山脊后方，水波局限在岸线内。右下角可以暂停或只看风景，Esc 返回。系统设置为减少动态效果时，页面直接呈现静态插画。

场景与手记配图为生成的同人插画。Vela 项目介绍和实拍图取自团队的《Vela》答辩稿，五次取放的工单与文末的六步交互示例分别标明。桌面推演展示原始库存与 S1 上下层对调两种摆法。六步顺序分别由上游的 `koch_autonomy/planner.py` 计算，结果保存在 `data/kochReplay.json`。[Koch 示例任务](https://github.com/SpaceFlight999/Koch_ACT/blob/main/examples/task.example.json)

MIMIR 演示把原仓库的概述（2 分钟）、核心场景（6 分钟）和项目总结（2 分钟）合成约 81 MB 的独立网页，只在访客打开播放器时加载。首页封面截自最终一帧，项目详情页使用核心场景中的研究工作区画面。更新时，将三份原 HTML 放到同一个文件夹，再用 Python 运行 `scripts/build-mimir-demo.py`，传入该文件夹路径后重新构建 Hugo。[MIMIR 原仓库](https://github.com/SpaceFlight999/ai4edu-MIMIR)

文字进场使用随站保存的 Anime.js 4.3.6，MIT 许可在 `assets/vendor/`。首页题字使用马善政毛笔楷书，正文使用 Noto Serif SC，西文斜体使用 Cormorant Garamond，字体子集与 OFL 许可在 `assets/fonts/`。[Anime.js](https://animejs.com/)

图集放大、滑动和缩放使用 PhotoSwipe 5.4.4（MIT），全文搜索使用 Fuse.js 7.1.0（Apache-2.0），两者均随站提供源码包发布的浏览器文件及许可证。图录参考 Hugo Gallery 的浏览方式，文章关联、标签与 RSS 使用 Hugo 自带功能。背景音乐使用提供的《Dreamy & Gentle Version》原始 M4A，波形取自同一音轨。播放器在左下角显示曲名和可拖动的波形，首次进入会尝试有声播放，受浏览器限制时在首次点击后开始。翻页沿用当前标签页的进度、音量与暂停选择。[Hugo Gallery](https://themes.gohugo.io/themes/hugo-theme-gallery/) · [PhotoSwipe](https://photoswipe.com/) · [Fuse.js](https://www.fusejs.io/)

读者可在正文夹书签，从「书桌 → 我的书签」恢复上次阅读位置。书签按站点存在本机浏览器内。

「作品 → 全部公开仓库」在打开目录时读取 GitHub 公开接口。无网络时显示构建时保存的目录，访客可以按名称或语言查找仓库。首页精选项目仍由作者决定。
