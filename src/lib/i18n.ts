export type Locale = 'en' | 'zh';

const dict = {
  en: {
    brand: 'Gemini Reset',
    skipToContent: 'Skip to main content',
    nav: {
      status: 'Status',
      history: 'History',
      odds: 'Odds',
      gaps: 'Gaps',
      feed: 'Feed',
      faq: 'FAQ',
      data: 'Data',
      toggleLanguage: 'Switch language to Simplified Chinese',
      toggleThemeDark: 'Switch to dark theme',
      toggleThemeLight: 'Switch to light theme',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    loading: {
      label: 'Loading quota reset history…',
    },
    error: {
      title: 'Could not load reset data',
      description: 'The local dataset failed to load. Check your connection and try again.',
      retry: 'Retry',
    },
    hero: {
      eyebrow: 'Quota Reset Tracker',
      title: 'Did Gemini or Antigravity reset today?',
      verdictNo: 'No reset today',
      verdictYes: 'A reset landed today',
      verdictSubNo: 'No one-off quota reset has been announced for {date} (UTC) yet.',
      verdictSubYes: 'A one-off quota reset was announced on {date} (UTC).',
      lastResetLabel: 'Last recorded reset',
      utcLabel: 'UTC',
      localLabel: 'Local',
      scopePrefix: 'Scope:',
      viewPost: 'View on X',
      noResetRecorded: 'No reset announcements recorded yet.',
    },
    badges: {
      full: 'Full reset',
      partial: 'Partial',
      banked: 'Banked',
      limitChange: 'Limit change',
      reviewed: 'Reviewed',
      auto: 'Auto',
    },
    stats: {
      daysSinceLast: 'Days since last reset',
      allTimeResets: 'All-time resets',
      avgGap: 'Avg. gap',
      medianGap: 'Median gap',
      longestWait: 'Longest wait',
      resetsPerMonth: 'Resets per month',
      limitChanges: 'Limit changes',
      daysUnit: 'd',
      perMonthUnit: '/mo',
    },
    waitGauge: {
      eyebrow: 'Current Wait',
      title: 'Wait distribution',
      summary: 'Current wait {days} — longer than {pct}% of past gaps',
      summaryZero: 'A reset landed today — current wait is under 1 day',
      minLabel: 'Min',
      medianLabel: 'Median',
      maxLabel: 'Max',
      nowMarker: 'Now',
      caption: 'Descriptive statistics of past announcements, not a prediction.',
      daysShort: '{n}d',
    },
    timeline: {
      eyebrow: 'History',
      title: 'Announcement timeline',
      subtitle: 'Every tracked quota reset and limit change from the first recorded post to today.',
      legendFull: 'Full reset',
      legendPartialBanked: 'Partial / Banked',
      legendLimitChange: 'Limit change',
      monthlyTitle: 'Resets per month',
      monthlySubtitle: 'Monthly reset counts stacked by type, with limit changes shown separately.',
      axisFull: 'Full resets',
      axisPartial: 'Partial / Banked',
      axisLimitChanges: 'Limit changes',
      tooltipOpenX: 'Open X post',
      todayLabel: 'Today',
      selectHint: 'Hover or focus any tick to inspect details.',
    },
    weekday: {
      eyebrow: 'Historical Cadence',
      title: 'Will it reset today?',
      todayTag: 'Today · ?',
      resetsCount: '{n} resets',
      resetSingle: '1 reset',
      takeaway: 'Most resets land on {days} ({pct}% of all tracked resets).',
      caption: 'Historical UTC day-of-week frequency across past announcements — not a probability or forecast.',
    },
    gaps: {
      eyebrow: 'Gap Analysis',
      title: 'Days between consecutive resets',
      histogramTitle: 'Wait length distribution',
      histogramSubtitle: 'Number of gaps falling into each day bucket (limit changes excluded).',
      daysLabel: 'days',
      gapsCount: 'Gaps',
      topWaitsTitle: 'Top 5 longest waits',
      topWaitsSubtitle: 'Longest intervals between two consecutive quota resets.',
      daysFull: '{n} days',
    },
    feed: {
      eyebrow: 'Announcement Feed',
      title: 'All tracked posts',
      filterAll: 'All',
      filterResets: 'Resets',
      filterLimitChanges: 'Limit changes',
      scopeAll: 'All scopes',
      scopeFull: 'Full',
      scopePartial: 'Partial',
      scopeBanked: 'Banked',
      scopePaidOnly: 'Paid-only',
      searchPlaceholder: 'Search posts or @handles…',
      searchAria: 'Search announcements',
      clearSearch: 'Clear search',
      sortNewest: 'Newest',
      sortOldest: 'Oldest',
      resultsCount: '{shown} of {total} posts',
      afterPrevious: '{n} days after the previous reset',
      expandText: 'Show full text',
      collapseText: 'Show less',
      viewOnX: 'View on X',
      alsoPostedBy: 'Also posted by {authors}',
      showMore: 'Show more ({n} remaining)',
      emptyTitle: 'No matching announcements',
      emptyDescription: 'Try adjusting your type filter, scope, or search query.',
      resetFilters: 'Reset filters',
    },
    faq: {
      eyebrow: 'FAQ',
      title: 'Frequently asked questions',
      items: [
        {
          id: 'what-is-reset',
          question: 'What is a one-off reset vs. my normal 5-hour / weekly refresh?',
          answer:
            'Your Antigravity plan includes standard recurring quota refreshes that reset automatically on a schedule — 5-hour rolling windows plus weekly caps on Pro and Ultra, weekly caps on Free and Plus (see the official plans page). A one-off reset is an unscheduled manual flush issued by the Google team — usually alongside major model launches, bug fixes, holidays, or capacity upgrades — that immediately clears your current usage counters so you can keep building without waiting for your normal cycle.',
          linkLabel: 'View official Antigravity plans & quota docs',
          linkUrl: 'https://antigravity.google/docs/plans',
        },
        {
          id: 'how-often',
          question: 'How often has Google done one?',
          answer:
            'Across {totalResets} tracked one-off resets since {firstDate}, Google has averaged about {pace} resets per month, with a mean gap of {meanGap} days and a median gap of {medianGap} days. Cadence varies widely: some weeks have seen multiple resets in a few days, while the longest wait reached {longestGap} days.',
        },
        {
          id: 'predictable',
          question: 'Can the next reset be predicted?',
          answer:
            'No. One-off resets are discretionary operational decisions tied to product releases, infrastructure changes, or team announcements. Past gaps, weekday frequencies, and percentiles on this page are purely descriptive statistics of history — they cannot predict when or whether another reset will occur.',
        },
        {
          id: 'plan-coverage',
          question: 'Does a reset cover every plan?',
          answer:
            'Usually, but not always. Most recent resets have covered everyone across all plans, while several earlier resets applied only to paid tiers (Pro / Ultra). Check the scope label and original X announcement on each entry to confirm whether free tiers were included.',
          linkLabel: 'Compare Antigravity plan tiers',
          linkUrl: 'https://antigravity.google/docs/plans',
        },
        {
          id: 'check-usage',
          question: 'How do I check my own usage?',
          answer:
            'In the Antigravity CLI, run the /usage command to inspect your remaining model quota and next scheduled refresh. In the desktop app or IDE, open the model picker and select "View Usage" (or open the quota usage dashboard in Settings) to see live remaining limits per model.',
          linkLabel: 'Read /usage CLI command reference',
          linkUrl: 'https://antigravity.google/docs/cli/commands/usage/',
        },
        {
          id: 'get-notified',
          question: 'How do I get notified when one happens?',
          answer:
            'Most one-off resets are announced first on X by Antigravity and Google AI team accounts (listed in the Data section below, especially @_mohansolo and @kevinhou22). Enabling post notifications for those accounts or subscribing to the Gemini Resets RSS feed at gemini-resets.com is the fastest way to catch an announcement.',
          linkLabel: 'Visit gemini-resets.com for RSS & feeds',
          linkUrl: 'https://gemini-resets.com/',
        },
      ],
    },
    aboutData: {
      eyebrow: 'About the Data',
      title: 'Sources, definitions, and attribution',
      watchedAccountsTitle: 'Watched X accounts',
      watchedAccountsSubtitle: 'Public announcements are monitored across these official and team accounts:',
      definitionsTitle: 'Event definitions',
      defLabels: {
        reset: 'Reset',
        banked: 'Banked',
        partial: 'Partial',
        limit_change: 'Limit change',
      },
      attributionPrefix: 'Data from',
      attributionSource: 'Gemini Resets (gemini-resets.com)',
      attributionMiddle: ', licensed under',
      attributionLicense: 'CC BY 4.0',
      disclaimer:
        'Unofficial. Not affiliated with Google. Gemini and Antigravity are trademarks of Google LLC.',
      snapshotLabel: 'Data snapshot:',
    },
    footer: {
      builtWith: 'Built with Google AI Studio',
      github: 'GitHub',
      copyright: '© 2026',
    },
    weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    weekdaysFull: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    weekdaysPlural: ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'],
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    monthsFull: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    relative: {
      justNow: 'Just now',
      minutesAgo: '{n} min ago',
      hoursAgo: '{n}h ago',
      dayAgo: '1 day ago',
      daysAgo: '{n} days ago',
      today: 'Today',
    },
  },
  zh: {
    brand: 'Gemini Reset',
    skipToContent: '跳转到主要内容',
    nav: {
      status: '状态',
      history: '历史',
      odds: '分布',
      gaps: '间隔',
      feed: '动态',
      faq: '问答',
      data: '数据',
      toggleLanguage: 'Switch language to English',
      toggleThemeDark: '切换到深色模式',
      toggleThemeLight: '切换到浅色模式',
      openMenu: '打开导航菜单',
      closeMenu: '关闭导航菜单',
    },
    loading: {
      label: '正在加载配额重置数据…',
    },
    error: {
      title: '无法加载重置数据',
      description: '本地数据文件加载失败，请检查网络连接后重试。',
      retry: '重试',
    },
    hero: {
      eyebrow: '配额重置追踪',
      title: '今天 Gemini 或 Antigravity 重置配额了吗？',
      verdictNo: '今天暂无重置',
      verdictYes: '今天有一次配额重置',
      verdictSubNo: '截至目前，{date}（UTC）尚未公布临时配额重置。',
      verdictSubYes: '已于 {date}（UTC）公布一次临时配额重置。',
      lastResetLabel: '最近一次重置',
      utcLabel: 'UTC',
      localLabel: '本地时间',
      scopePrefix: '覆盖范围：',
      viewPost: '在 X 查看',
      noResetRecorded: '暂无已记录的重置公告。',
    },
    badges: {
      full: '全量重置',
      partial: '部分重置',
      banked: '自助领取',
      limitChange: '额度调整',
      reviewed: '已审核',
      auto: '自动收录',
    },
    stats: {
      daysSinceLast: '距上次重置',
      allTimeResets: '累计重置次数',
      avgGap: '平均间隔',
      medianGap: '中位间隔',
      longestWait: '最长等待',
      resetsPerMonth: '月均重置',
      limitChanges: '额度调整',
      daysUnit: '天',
      perMonthUnit: '次/月',
    },
    waitGauge: {
      eyebrow: '当前等待',
      title: '历史间隔分布',
      summary: '当前已等待 {days} — 超过历史上 {pct}% 的间隔',
      summaryZero: '今天刚刚重置 — 当前等待不足 1 天',
      minLabel: '最短',
      medianLabel: '中位数',
      maxLabel: '最长',
      nowMarker: '当前',
      caption: '仅为历史公告的描述性统计，不构成任何预测。',
      daysShort: '{n}天',
    },
    timeline: {
      eyebrow: '历史记录',
      title: '公告时间线',
      subtitle: '从首条记录至今的所有配额重置与额度调整公告。',
      legendFull: '全量重置',
      legendPartialBanked: '部分 / 自助',
      legendLimitChange: '额度调整',
      monthlyTitle: '每月重置统计',
      monthlySubtitle: '按重置类型堆叠展示月度次数，额度调整以独立细柱呈现。',
      axisFull: '全量重置',
      axisPartial: '部分 / 自助',
      axisLimitChanges: '额度调整',
      tooltipOpenX: '查看 X 原帖',
      todayLabel: '今天',
      selectHint: '悬停或键盘聚焦任意刻度查看详情。',
    },
    weekday: {
      eyebrow: '星期分布',
      title: '今天会重置吗？',
      todayTag: '今天 · ?',
      resetsCount: '{n} 次重置',
      resetSingle: '1 次重置',
      takeaway: '历史上重置最常发生在{days}（占全部重置的 {pct}%）。',
      caption: '基于历史公告的 UTC 星期出现频率统计，不代表概率或预测。',
    },
    gaps: {
      eyebrow: '间隔分析',
      title: '相邻两次重置的间隔天数',
      histogramTitle: '等待时长直方图',
      histogramSubtitle: '落入各天数区间的重置间隔数量（已排除额度调整）。',
      daysLabel: '天',
      gapsCount: '间隔次数',
      topWaitsTitle: '历史最长等待 Top 5',
      topWaitsSubtitle: '相邻两次配额重置之间间隔最长的五段时期。',
      daysFull: '{n} 天',
    },
    feed: {
      eyebrow: '公告动态',
      title: '全部已追踪帖文',
      filterAll: '全部',
      filterResets: '仅重置',
      filterLimitChanges: '额度调整',
      scopeAll: '全部范围',
      scopeFull: '全量',
      scopePartial: '部分',
      scopeBanked: '自助',
      scopePaidOnly: '仅付费方案',
      searchPlaceholder: '搜索公告正文、@账号、模型名…',
      searchAria: '搜索公告',
      clearSearch: '清除搜索',
      sortNewest: '最新优先',
      sortOldest: '最早优先',
      resultsCount: '显示 {shown} / 共 {total} 条',
      afterPrevious: '距上一次重置 {n} 天',
      expandText: '展开全文',
      collapseText: '收起全文',
      viewOnX: '在 X 查看',
      alsoPostedBy: '同步转发：{authors}',
      showMore: '加载更多（剩余 {n} 条）',
      emptyTitle: '没有匹配的公告',
      emptyDescription: '请尝试切换类型筛选、范围或修改搜索关键词。',
      resetFilters: '重置筛选',
    },
    faq: {
      eyebrow: '常见问题',
      title: '常见问题解答',
      items: [
        {
          id: 'what-is-reset',
          question: '临时配额重置与常规的 5 小时 / 每周刷新有什么区别？',
          answer:
            'Antigravity 方案本身包含按固定周期自动恢复的常规配额刷新（Pro / Ultra 为 5 小时滚动窗口加每周上限，Free / Plus 为每周上限，以官方方案页为准）。临时配额重置（One-off reset）是 Google 团队在常规周期之外手动触发的一次性清零——通常伴随新模型发布、故障修复、节假日或算力升级——会立刻清空当前用量计数，无需等待常规刷新。',
          linkLabel: '查看 Antigravity 官方方案与配额文档',
          linkUrl: 'https://antigravity.google/docs/plans',
        },
        {
          id: 'how-often',
          question: 'Google 多久会重置一次？',
          answer:
            '自 {firstDate} 以来共记录了 {totalResets} 次临时重置，平均每月约 {pace} 次，平均间隔 {meanGap} 天，中位间隔 {medianGap} 天。实际节奏波动较大：有时一周内会连续重置多次，而最长的一次等待达到了 {longestGap} 天。',
        },
        {
          id: 'predictable',
          question: '下一次重置可以预测吗？',
          answer:
            '不能。临时重置完全取决于产品发布、架构优化或团队临时安排。本页面的历史间隔、星期频率和百分位均仅为历史描述性统计，无法用于预测未来是否或何时重置。',
        },
        {
          id: 'plan-coverage',
          question: '每次重置都会覆盖所有订阅方案吗？',
          answer:
            '大多数情况下会，但并非绝对。近期大部分重置覆盖所有用户（免费与付费），而早期曾有多次重置仅针对付费方案（Pro / Ultra）。请在每条动态中查看范围标签与 X 原文确认适用范围。',
          linkLabel: '对比 Antigravity 各方案权益',
          linkUrl: 'https://antigravity.google/docs/plans',
        },
        {
          id: 'check-usage',
          question: '如何查看我自己的剩余配额？',
          answer:
            '在 Antigravity CLI 中运行 /usage 命令即可查看各模型剩余额度与下次常规刷新时间。在桌面客户端或 IDE 中，打开模型选择器并点击“View Usage”（或在设置面板打开配额用量仪表板）即可查看实时用量。',
          linkLabel: '阅读 /usage CLI 命令文档',
          linkUrl: 'https://antigravity.google/docs/cli/commands/usage/',
        },
        {
          id: 'get-notified',
          question: '如何在重置发生时第一时间收到通知？',
          answer:
            '绝大多数临时重置会由 Antigravity 与 Google AI 团队成员首发在 X 上（详见下方“数据说明”中的关注账号列表，尤其是 @_mohansolo 与 @kevinhou22）。开启这些账号的发帖提醒，或订阅 gemini-resets.com 提供的 RSS 源，是最快获知重置消息的方式。',
          linkLabel: '访问 gemini-resets.com 获取 RSS 订阅',
          linkUrl: 'https://gemini-resets.com/',
        },
      ],
    },
    aboutData: {
      eyebrow: '数据说明',
      title: '数据来源、术语定义与署名',
      watchedAccountsTitle: '持续追踪的 X 账号',
      watchedAccountsSubtitle: '公开重置公告来源于以下官方与核心团队账号：',
      definitionsTitle: '事件类型定义',
      defLabels: {
        reset: '重置 (Reset)',
        banked: '自助重置 (Banked)',
        partial: '部分重置 (Partial)',
        limit_change: '额度调整 (Limit change)',
      },
      attributionPrefix: '数据来自',
      attributionSource: 'Gemini Resets (gemini-resets.com)',
      attributionMiddle: '，采用',
      attributionLicense: 'CC BY 4.0',
      disclaimer:
        '非官方项目，与 Google 无任何关联。Gemini 与 Antigravity 均为 Google LLC 的商标。',
      snapshotLabel: '数据快照时间：',
    },
    footer: {
      builtWith: 'Built with Google AI Studio',
      github: 'GitHub',
      copyright: '© 2026',
    },
    weekdaysShort: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    weekdaysFull: ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'],
    weekdaysPlural: ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'],
    monthsShort: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    monthsFull: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    relative: {
      justNow: '刚刚',
      minutesAgo: '{n} 分钟前',
      hoursAgo: '{n} 小时前',
      dayAgo: '1 天前',
      daysAgo: '{n} 天前',
      today: '今天',
    },
  },
} as const;

export type Dictionary = (typeof dict)['en'];

export function getDictionary(locale: Locale): Dictionary {
  return dict[locale] as unknown as Dictionary;
}

/**
 * Interpolates `{key}` tokens inside a localized template string.
 */
export function interpolate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    key in vars ? String(vars[key]) : `{${key}}`
  );
}

/**
 * Formats a localized relative time string (e.g. "9 days ago" / "9 天前").
 */
export function formatRelativeTime(
  isoDate: string,
  now: Date,
  locale: Locale
): string {
  const d = getDictionary(locale);
  const diffMs = Math.max(0, now.getTime() - new Date(isoDate).getTime());
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.round(diffMs / 86_400_000);

  if (diffMin < 2) return d.relative.justNow;
  if (diffHours < 1) return interpolate(d.relative.minutesAgo, { n: diffMin });
  if (diffHours < 24) return interpolate(d.relative.hoursAgo, { n: diffHours });
  if (diffDays === 1) return d.relative.dayAgo;
  return interpolate(d.relative.daysAgo, { n: diffDays });
}

/**
 * Formats a day duration phrase like "9 days" / "9 天" or "1 day" / "1 天".
 */
export function formatDaysDuration(days: number, locale: Locale): string {
  if (locale === 'zh') {
    return `${days} 天`;
  }
  return days === 1 ? '1 day' : `${days} days`;
}

/**
 * Formats an ISO UTC date string into a crisp UTC timestamp string.
 */
export function formatUtcTimestamp(isoDate: string, locale: Locale): string {
  const date = new Date(isoDate);
  const year = date.getUTCFullYear();
  const monthIdx = date.getUTCMonth();
  const day = date.getUTCDate();
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');

  if (locale === 'zh') {
    return `${year}年${monthIdx + 1}月${day}日 ${hh}:${mm} UTC`;
  }
  const monthName = dict.en.monthsShort[monthIdx];
  return `${monthName} ${day}, ${year} · ${hh}:${mm} UTC`;
}

/**
 * Formats an ISO date string into the viewer's local timezone with zone abbreviation.
 */
export function formatLocalTimestamp(isoDate: string, locale: Locale): string {
  const date = new Date(isoDate);
  try {
    return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

/**
 * Formats a short UTC date like "Dec 5, 2026" or "2026年12月5日".
 */
export function formatShortUtcDate(isoDate: string, locale: Locale): string {
  const date = new Date(isoDate);
  const year = date.getUTCFullYear();
  const monthIdx = date.getUTCMonth();
  const day = date.getUTCDate();
  if (locale === 'zh') {
    return `${year}年${monthIdx + 1}月${day}日`;
  }
  return `${dict.en.monthsShort[monthIdx]} ${day}, ${year}`;
}

/**
 * Formats a month header from year + 0-indexed month (e.g., "December 2026" / "2026年12月").
 */
export function formatMonthHeading(year: number, monthIndex: number, locale: Locale): string {
  if (locale === 'zh') {
    return `${year}年${monthIndex + 1}月`;
  }
  return `${dict.en.monthsFull[monthIndex]} ${year}`;
}

/**
 * Formats a compact month axis tick (e.g., "May '26" / "26年5月").
 */
export function formatMonthAxis(year: number, monthIndex: number, locale: Locale): string {
  const shortYear = String(year).slice(-2);
  if (locale === 'zh') {
    return `${shortYear}年${monthIndex + 1}月`;
  }
  return `${dict.en.monthsShort[monthIndex]} '${shortYear}`;
}
