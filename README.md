# 雪的距离

> 从云端到掌心，一场雪要走多远。

《Web 前端开发》课程设计作品。一个关于「雪」的中文专题网站：6 个一级栏目、40 个 HTML 页面，含可旋转的 3D 雪晶、带注释与 AI 朗读的雪诗文、配课本式原创插图的历史故事、雪的归处，以及一个约 10 秒可通关的接雪小游戏。

## 线上预览

- 网站：<https://kachimira3.github.io/snow-distance/>
- 仓库：<https://github.com/kachimira3/snow-distance>

## 快速开始

```powershell
# 在「雪的距离」目录下执行（Python 3）
python -m http.server 8765
# 浏览器打开 http://127.0.0.1:8765/
```

> 请用本地服务器打开，不要直接双击 HTML。站内搜索用 jQuery `$.getJSON` 读 `data/search-index.json`（AJAX），`file://` 下会被浏览器拦截，页面会给出提示；其余页面在 `file://` 下也大体能看，但推荐用服务器。

也可以用 VS Code 的 Live Server 等静态服务器。**不需要任何后端/数据库/构建步骤**。

## 有什么

| 一级栏目 | 文件夹 | 内容 |
| --- | --- | --- |
| 01 雪从哪里来 | `01-origin/` | 雪的形成、雪晶长大、雪/霰/雹/雨夹雪、温度层、降雪量 |
| 02 雪的样子 | `02-shape/` | **旋转雪晶**、六角对称、雪晶图鉴、雪晶摄影史、人造雪、雪为什么白 |
| 03 雪的诗文 | `03-poetry/` | 唐诗、宋诗、词与文、四种意象、**雪字飞花令**；13 首诗词 + 1 篇小品文的注释 + AI 朗读 |
| 04 雪的故事 | `04-stories/` | 咏絮、程门立雪、雪夜访戴、雪夜入蔡州、虚构的雪；每篇有原创插图 |
| 05 雪的归处 | `05-after/` | 融化、雪线、冰川、融雪与河流、雪少了（气候） |
| 06 接雪 | `06-game/` | Canvas 小游戏：接满 10 格 → 走到雪堆 → 按空格 → 堆雪人 |

另加：首页（雪夜首屏）、`about.html` 设计手记、`sources.html` 参考来源、`search.html` 站内搜索。

- 每个栏目 6 页 = 栏目页 1 + 内容页 5，共 **36** 页；再加 4 个全站页面，共 **40** 个 HTML。
- 交付目录已按提交说明摆好：`Docs/ Images/ Videos/ Audios/ Styles/ Design/ Source/`（另加存放脚本与数据的 `Scripts/ data/`）。

## 五处可动手的交互

1. **02 栏 · 旋转雪晶** —— 原创六臂雪晶 SVG 叠成 5 层，CSS 3D + 原生 JS 做「上下俯仰 / 左右环绕」两轴旋转；指针移动、触摸拖动、方向键都可以；有「自动旋转 / 复位」。
2. **全站 · 飘雪背景** —— `Scripts/snowfall.js` 在带 `with-snow` 的纸白页面自动生成 canvas 飘雪，密度低、可开关，尊重 `prefers-reduced-motion`。
3. **03 栏 · AI 朗读 + 飞花令** —— 「听朗读」按钮播 `Audios/03-poetry/` 里的 14 段 MP3（Edge TTS，普通话音色），失败时退回浏览器 `speechSynthesis`；飞花令 10 题，答错可重试、答对给赏析，结束有分数与「再来一次」。
4. **04 栏 · 课本式插图** —— 五幅原创 16:9 SVG，一键一篇；每篇有「史载 / 虚构」标签、原文引文、字词小注、「读一读，想一想」。
5. **06 栏 · 接雪小游戏** —— 纯 Canvas 2D：小雪花 +1、大雪花 +2，固定序列、无失败条件；接满 10 格 → 左边雪堆亮起 → 走过去 → 按空格（或按钮）→ 1.25 秒堆雪人 → 画面定格在雪人上并显示用时。命中自动续写「最佳成绩」（localStorage）。
6. **站内搜索** —— 页面头部页脚的「站内搜索」进入 `search.html`：jQuery `$.getJSON('data/search-index.json')` 全站 AJAX 搜索，支持 `?q=关键词`、输入防抖、实时高亮。

## 验收对照

| 要求 | 本作 |
| --- | --- |
| 6 个一级栏目、网页总数 ≥ 36 页 | 6 栏 × 6 页 = 36；另 4 个全站页，共 **40** |
| 独立 Logo 与基本 VI 要素 | `Design/logo/` 四份 SVG、`Design/视觉规范.md`；页头/favicon 实际使用 |
| 文字/图片/视频/音频/动画至少 3 类 | **文字 + 原创 SVG 图片 + 原创动画**（Canvas 飘雪、旋转雪晶、接雪游戏）三类；无视频。AI 朗读是附加功能，不拿它凑「原创音频」 |
| 原创内容 ≥ 50%，转载注明出处 | 文案、注释、小译、赏析、插图全部自己写/画；古籍引文与科普资料均标注来源（`sources.html`） |
| HTML5 / CSS3 / JS / jQuery / AJAX | HTML5 语义标签、CSS 自定义属性与 Grid/Flex、原生 JS、jQuery 3.7.1（外部无 CDN，本地 `Scripts/vendor/`）、`$.getJSON` 站内搜索 |
| 不得用 PHP/JSP 等后端 | 纯静态，无后端无数据库；本地静态服务器仅为预览 |
| 1024×768 最佳，兼容平板/手机 | 1024×768 全站无横向溢出；检查了 1440、1024、390 宽。首页 / 02 栏 / 06 栏均有响应式布局 |
| 主题与设计元素 | 「雪」：六角雪晶、雪夜→纸白、六出、距离；含「自然现象 / 故事 / 传统文化」 |
| 提交目录 | 顶层有 `Docs/ Images/ Videos/ Audios/ Styles/ Design/ Source/`；设计稿与源文件已补 |
| 网站 + 汇报 PPT | `Docs/雪的距离_汇报PPT.pptx`（约 12 页） |

## 目录

```text
雪的距离/
├─ index.html               首页（雪夜首屏）
├─ about.html               设计手记
├─ sources.html             参考来源
├─ search.html              站内搜索（jQuery AJAX）
├─ 01-origin/ … 06-game/    6 个栏目 × 6 页
├─ Styles/                  tokens.css（设计变量）· base.css · 各栏 css
├─ Scripts/                 site.js · snowfall.js · home.js · 02/03/06 的交互 · vendor/jquery-3.7.1.min.js
├─ Images/                  原创 SVG：雪晶、六种雪晶图鉴、5 幅故事插图、雪线、雪人、logo
├─ Audios/03-poetry/        14 段 AI 朗读 MP3 + 说明.md
├─ Videos/                  说明.md（本站无视频）
├─ data/                    site-map.json · search-index.json · poems.json
├─ Design/                  视觉规范 · logo · 页面线框 · screens 截图
├─ Source/                  所有原创 SVG 源文件 · 朗读文本与生成说明 · 参考
├─ Docs/                    汇报 PPT、验收清单
├─ README.md
```

## 主要交互的实现位置

| 交互 | 文件 |
| --- | --- |
| 首页雪夜 Canvas 飘雪 + 滚动入场 | `Scripts/home.js` · `Styles/home.css` |
| 02 旋转雪晶（CSS 3D） | `Scripts/02-shape.js` · `Styles/02-shape.css` · `Images/02-shape/snow-crystal.svg` |
| 03 朗读 | `Scripts/03-poetry.js`（共用 `Audio`，同时只播一个）· `Audios/03-poetry/` |
| 03 飞花令 | `Scripts/03-poetry.js` 后半 · `03-poetry/05-feihualing.html` |
| 04 插图 | `Images/04-stories/*.svg`（`Source/04-stories/` 有同一份） |
| 06 接雪 | `Scripts/06-game.js` · `06-game/play.html` · `Styles/06-game.css` |
| 全站飘雪 | `Scripts/snowfall.js`（body 加 `with-snow` 即启用） |
| 站内搜索 | `Scripts/search.js` · `data/search-index.json` |

## 验证

- **链接**：40 个 HTML 中 940 个内链/资源链接全部可解析；锚点均可命中（自写脚本检查）。
- **页面**：Playwright（Chromium/Edge 无头）逐页打开 40 页，控制台错误 0、缺失图片 0、重复 id 0、1024 宽横向溢出 0。
- **手机**：390×844 逐页检查：横向溢出 0，控制台错误 0。
- **接雪**：无头自动游玩：约 11 秒通关（含 0.5 秒停顿读提示）→ 出现通关面板；`再玩一次` 可重开。连续模拟键盘 ← → 与空格可用。
- **飞花令**：10/10 → 结果页 → 再来一次回到第 1 题（自动化跑通）。
- **旋转雪晶**：指针移动后 `transform` 从 `rotateY(-16deg)` 变为 `rotateY(108deg)`；自动旋转 / 复位可用。
- **搜索**：初始 39 项；输入「冰川」→ 2 项；URL 更新为 `?q=冰川`。

## 已知说明

- 题目中「IE7–11、Opera、遨游…」是旧时代浏览器清单；本作按 **Web 标准 + 现代浏览器**（Edge/Chrome/Firefox）实现（CSS 自定义属性、CSS Grid、`fetch` 等旧 IE 不支持），未为 IE7–11 做额外兼容。
- AI 朗读对个别多音字的读音不保证 100% 正确，页面已注明「以教材与权威注本为准」。
- 站内搜索覆盖标题、栏目与简介，不是全文检索。
- 字体只用系统字栈（宋体/黑体），没有打包字体文件。

## 原创声明

本项目为**独立完成**：选题与设计、文案、插图、代码、素材整理与验收。没有使用现成网页模板；没有盗用他人的照片或插画。引文、文献与外部资料在页面末尾及 `sources.html` 逐条列出。
