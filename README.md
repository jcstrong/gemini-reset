# Gemini Reset

> 今天 Gemini / Antigravity 的配额重置了吗？—— 非官方的一次性额度重置追踪看板：时间线、间隔统计、公告原文，中英双语。

- 线上地址：<https://gemini-reset.is-an.ai>（备用：<https://gemini-reset.pages.dev>；Cloudflare Pages 项目 `gemini-reset`，子域来自 [is-an.ai](https://is-an.ai)）
- 数据来源：[Gemini Resets](https://gemini-resets.com/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)），本项目只做前端呈现与统计
- 非官方项目，与 Google 无关。Gemini、Antigravity 是 Google LLC 的商标

## 功能

- **今日结论（UTC）**：今天有没有一次性重置；最近一次重置的时间（UTC + 本地）、范围、来源推文
- **统计卡**：距上次重置天数、累计次数、月均频率、平均 / 中位间隔、最长等待、额度调整次数
- **等待标尺**：当前等待落在历史间隔分布的什么位置
- **历史时间线 + 每月柱状图**：全量 / 部分重置分色，额度调整单列
- **星期分布**：历史上重置落在各 UTC 星期几的占比（是频率，不是概率）
- **间隔分析**：相邻重置间隔直方图 + 最长等待 Top 5
- **公告流**：按类型 / 范围筛选、搜索、展开原文、跳转 X
- FAQ、数据来源与术语定义、署名
- 深色 / 浅色主题，EN / 简体中文切换，移动端适配

## 数据

- **数据流**：页面打开时先向 [gemini-resets.com/data/resets.json](https://gemini-resets.com/data/resets.json) 取最新数据（上游允许跨域读取、边缘缓存 5 分钟），取不到才退回自带的 `public/data/resets.json` 快照；之后每 5 分钟、以及标签页切回前台时自动重取，所以新重置发布后十来分钟内页面会自己更新，不需要重新部署（逻辑在 `src/lib/liveData.ts`）。
- 后台刷新发现新重置时，页面弹一条提示并更新主角；页脚显示「实时数据 · 更新于 HH:MM」，连不上上游时显示「离线快照」。
- `public/data/resets.json`：兜底用的快照（全部事件，最新在前）。`kind` 为 `reset` 的才是重置；`limit_change` 是额度调整，不计入任何重置统计。`public/data/summary.json`：上游预计算的汇总与术语定义，只用于交叉核对；页面上的数字全部现算（`src/lib/stats.ts`）。

## 开发

Node 20+（实测 Node 26 / npm 11）。

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 统计函数单测
npm run lint       # tsc --noEmit
npm run build      # 产物在 dist/
```

## 目录

- `src/lib/stats.ts` — 全部统计计算（纯函数），`stats.test.ts` 为单测
- `src/lib/i18n.ts` — 中英文案
- `src/components/` — Nav / StatusHero / StatTiles / WaitGauge / Timeline / MonthlyChart / WeekdayStrip / GapHistogram / Feed / Faq / AboutData / Footer
- `public/data/` — 数据快照

## 来源

前端由 Google AI Studio（Build · Gemini 4 Neon · Max 模式）根据需求说明生成，导出后做了少量修正：去掉未使用的模板依赖、补 favicon、中文单位统一、FAQ 里各套餐刷新周期的口径对齐官方文档。
