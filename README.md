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
- **全局「I want reset」点数**：按钮数字是所有浏览器共享的累计值，换个浏览器 / 设备不会归零（见下文「全局点数」）
- 深色 / 浅色主题，EN / 简体中文切换，移动端适配

## 数据

- **数据流**：页面打开时先向 [gemini-resets.com/data/resets.json](https://gemini-resets.com/data/resets.json) 取最新数据（上游允许跨域读取、边缘缓存 5 分钟），取不到才退回自带的 `public/data/resets.json` 快照；之后每 5 分钟、以及标签页切回前台时自动重取，所以新重置发布后十来分钟内页面会自己更新，不需要重新部署（逻辑在 `src/lib/liveData.ts`）。
- 后台刷新发现新重置时，页面弹一条提示并更新主角；页脚显示「实时数据 · 更新于 HH:MM」，连不上上游时显示「离线快照」。
- `public/data/resets.json`：兜底用的快照（全部事件，最新在前）。`kind` 为 `reset` 的才是重置；`limit_change` 是额度调整，不计入任何重置统计。`public/data/summary.json`：上游预计算的汇总与术语定义，只用于交叉核对；页面上的数字全部现算（`src/lib/stats.ts`）。

## 全局点数（I want reset 计数）

英雄区的「I want reset」按钮数字是**全站共享的累计值**：每次点击向 `POST /api/votes` 原子 +1（单条 SQL UPSERT，并发不会丢票），页面打开时 `GET /api/votes` 读回总数。实现是一个极小的 Pages Function（`functions/api/votes.ts`），存储用 Cloudflare D1 的一行表，免费额度足够。

存储是一次性的两项配置，**已经配好（2026-12-15）**：D1 库 `gemini-reset-votes` 已创建，并以变量名 `DB` 绑定到 Pages 项目 `gemini-reset` 的 production 和 preview，之后 push 即自动生效。换库或重建项目时按下面两步重做：

1. 建库：Dashboard → **Storage & Databases → D1** → Create database，名字随意（如 `gemini-reset-votes`），位置选 Automatic 即可。表不用手动建，Function 首次请求时会 `CREATE TABLE IF NOT EXISTS` 自建。
2. 绑定：**Workers & Pages → gemini-reset → Settings → Functions（Bindings）→ D1 database bindings** → Add binding：变量名必须填 **`DB`**，数据库选上一步建的那个。

绑定缺失或 D1 出错时，函数会回 503，前端自动退回旧的 localStorage 行为（只数本浏览器），页面不会报错。

本地联调：`npm run build && npx wrangler pages dev dist --d1 DB --port 8788`（本地模拟 D1，无需登录），配合 `npm run dev`，vite 已把 `/api` 代理到 8788。只跑 `npm run dev` 也行，此时点数退回本地模式。

## 观测：怎么查真实点击与真人访问（2026-12-30 核过一次）

- **点击**：`votes` 表只有一行总数，没有按次记录，分不出谁点的。审计走 Cloudflare GraphQL（账户级）`d1QueriesAdaptiveGroups`：`databaseId` + `date_geq` 过滤，按 `datetimeHour` / `query` 分组——`…ON CONFLICT…` 那条 UPSERT 的执行次数 ≈ 投票数。查询日志有保留期（实测只回 ~15 天）且与总数有少量出入，计数器为准。
- **别把 Function 调用量当页面加载**：页面开着且可见时每 15 秒轮询一次 `/api/votes`（`src/lib/votes.ts` 的 `POLL_INTERVAL_MS`，切回前台也拉一次），一个标签页 = 240 请求/小时。`pagesFunctionsInvocationsAdaptiveGroups`（`scriptName: pages-worker--26689429-production`）的 requests 绝大部分是开着的标签页在轮询，上线周单日 ~1 万是开发时开着的几个标签页。
- **真人访问看 Cloudflare 账户级 HTTP Traffic**：面板数字 = GraphQL `httpRequestsAdaptiveGroups` 里 `requestSource: "eyeball"` 的行；自定义域和 `*.pages.dev` 都在，用 `clientRequestHTTPHost_in` 一起过滤。"Visits" 的官方定义只是「referer 不等于本域的 HTML 响应」，不是人头数。按 `userAgent` + `clientIP` 分组后要剔除：自己的出口（SG 代理 34.177.92.76、家庭 IPv6 前缀 240e:305:…）、Hearth 的探活（`Go-http-client/2.0` 每分钟 1 次 = 162 上 `hearth serve`，Go 二进制；`hearth-embed-check` 每小时 1 次）、已知爬虫/扫描段、以及机房 IP 上轮换 UA 的无头浏览器舰队（AWS/GCP/WARP，签名一致：4–7 请求、1–2 次 API、248 KB 资源）。真人会话的标志：住宅 IP + 真实浏览器 UA + `/api/votes` 轮询 ≥ 5（停留 >75 秒）。
- 基线（12-14 → 12-30）：两个域名共 65k 请求 / 25.8k visits，其中自己的 61.4k / 24.4k；非自己 3.8k 请求 / 1.4k visits（482 个 IP）几乎全是爬虫；唯一像真人的会话是一个中国电信住宅 IPv6（12-28 09–10 点 CST，37 分钟、9 次翻页、0 投票；未排除是站长本人在别的网络）。100 票全部是站长自点。本项目没开 Cloudflare Web Analytics（RUM 无数据）。

## 开发

Node 20+（本地实测 Node 26 / npm 11，CI 用 Node 24）。

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 单测：统计、数据校验、月亮分配
npm run lint       # tsc --noEmit
npm run build      # 产物在 dist/；postbuild 会自动移除 dist/refpic（见 scripts/prune-refpic.mjs）
```

## 部署

推送到 `main` 就会自动上线：`.github/workflows/deploy.yml` 依次做类型检查、单测、构建，再用 `wrangler pages deploy` 上传到 Cloudflare Pages 项目 `gemini-reset`（https://gemini-reset.is-an.ai 与 https://gemini-reset.pages.dev），最后核对线上 HTML 引用的是本次构建的脚本。也可以在 Actions 页手动触发。

这个 Pages 项目是 Direct Upload 类型，Cloudflare 那边没有连 GitHub，所以自动部署靠这条 workflow。仓库需要在 Settings → Secrets and variables → Actions 里配置 `CLOUDFLARE_API_TOKEN`（Cloudflare → My Profile → API Tokens，权限 Account / Cloudflare Pages / Edit）；没有这个 Secret 时运行会在 Secrets 一步停下并给出提示。

手动部署（本机已 `wrangler login`）：`npm run build && npx wrangler pages deploy ./dist --project-name gemini-reset --branch main`。

## 目录

- `src/App.tsx` — 装配、数据加载与后台刷新、主题 / 语言切换
- `functions/` — Pages Functions：`api/votes.ts` 提供全局点数的读 / 原子累加接口
- `src/components/` — TopHud、HeroStage（主角：天数计数 + 3D 月亮）、PowerMoonCanvas、MoonCollection、MoonDetailModal、OdysseyLog（统计条与页脚）、KingdomBackdrop
- `src/lib/stats.ts` — 全部统计计算（纯函数）；`liveData.ts` — 上游拉取、校验、新重置检测（各有单测）
- `src/lib/moons.ts` / `threeMoon.ts` / `moonThumbnails.ts` — 每次重置对应的月亮与 3D 渲染
- `src/lib/i18n.ts` — 中英文案
- `public/data/` — 兜底数据快照；`public/refpic/` — 设计参考图，不参与部署

## 来源

第一版前端由 Google AI Studio（Build · Gemini 4 Neon · Max 模式）按需求说明生成；随后用 Antigravity 改成 Power Moon 3D 版；实时数据与自动部署由 Hermes 补上。
