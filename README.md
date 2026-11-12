# SPF FastBuilder

快速生成北美保健品 Supplement Facts 面板图（透明底 PNG / SVG），用于粘贴到 Canva。

## 使用
1. 下载或 clone 本仓库，解压到任意文件夹
2. 用 Chrome 或 Edge 双击打开 `index.html`（无需安装、无需联网）

## 功能
- 5 种版式：FDA 经典、Canva 现用风格、瓶贴窄版、双栏宽版、极简无框
- 9 套开源可商用字体，标题 / 正文分别可选
- %DV 按 FDA 2016 版 DV 表自动计算，可手动覆盖；无 DV 的成分自动标 †
- 表格逐行录入，或从 Excel / 文本粘贴批量导入
- 导出：复制 PNG 到剪贴板、下载 PNG（1x–4x）、下载 SVG（文字已转轮廓）
- 内容自动保存在浏览器；“导出配方 / 载入配方”可存成 JSON 在不同电脑间迁移

## 扩展
- 新版式：在 `js/templates.js` 复制一份参数修改
- 新字体：把 ttf 放进 `fonts/src/`，运行 `tools/build-fonts.ps1` 重新生成 `fonts/fonts-data.js`，再到 `js/fonts.js` 登记
