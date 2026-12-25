import type { MoonVariantId } from './moons';

export type Locale = 'en' | 'zh';

export interface MoonCopy {
  name: string;
  kingdom: string;
}

export interface Dictionary {
  meta: {
    pageTitle: string;
    skipToContent: string;
  };
  hud: {
    brand: string;
    moonsCountLabel: (count: number) => string;
    switchToDay: string;
    switchToNight: string;
    dayName: string;
    nightName: string;
    langToggleAria: string;
    langButton: string;
  };
  loading: {
    label: string;
    caption: string;
  };
  error: {
    title: string;
    description: string;
    retry: string;
  };
  live: {
    updatedLive: (timeStr: string) => string;
    snapshotNote: string;
    newResetToast: (count: number) => string;
    dismiss: string;
  };
  hero: {
    statusYes: string;
    statusNo: string;
    statusPreview: string;
    utcToday: (dateStr: string) => string;
    daysUnit: (days: number) => string;
    sinceLastReset: string;
    resetTodayCaption: string;
    waitMoodFresh: string;
    waitMoodNormal: string;
    waitMoodThirsty: string;
    waitMoodDrought: string;
    lastResetLine: (dateStr: string, moonName: string, percentile: number) => string;
    todayResetLine: (author: string, timeStr: string) => string;
    wantResetButton: string;
    wantResetAria: (count: number) => string;
    interactHint: string;
    previewButton: string;
    exitPreviewButton: string;
    cyclePreviewColor: string;
    scrollToMoons: (count: number) => string;
    canvasAriaNoReset: string;
    canvasAriaReset: (moonName: string) => string;
    canvasAriaRecentReset: (moonName: string, days: number) => string;
  };
  collection: {
    heading: string;
    subheading: (resetCount: number) => string;
    filterResetsOnly: (count: number) => string;
    filterAllEvents: (count: number) => string;
    moonNumber: (n: number) => string;
    policyBadge: string;
    gapShort: (days: number) => string;
    firstResetTag: string;
    openDetailAria: (label: string) => string;
    scopeEveryone: string;
    scopePaid: string;
    galleryHeading: string;
    toggleOpen: (count: number) => string;
    toggleClose: string;
  };
  modal: {
    closeAria: string;
    resetTitle: (n: number, moonName: string) => string;
    policyTitle: string;
    announcedAt: string;
    gapAfterPrev: string;
    scope: string;
    verification: string;
    verificationCurated: string;
    verificationReviewed: string;
    verificationProvisional: string;
    relatedPosts: string;
    viewOriginalPost: string;
    dragHint: string;
    noGapFirst: string;
    daysCount: (days: number) => string;
  };
  log: {
    statResets: string;
    statAverage: string;
    statLongest: string;
    statTodayOdds: (weekdayShort: string) => string;
    daysShort: (days: number) => string;
    toggleOpen: string;
    toggleClose: string;
    weekdayHeading: string;
    weekdayCaption: (todayWeekday: string, pct: number) => string;
    weekdaysShort: [string, string, string, string, string, string, string];
    gapsHeading: string;
    gapsCaption: (median: number, mean: number) => string;
    bucketDays: (label: string) => string;
    topWaitsHeading: string;
    timelineHeading: string;
    timelineCaption: (gapCount: number, hasOngoing: boolean) => string;
    timelineAvgLabel: (mean: number) => string;
    timelineDroughtLegend: string;
    timelineOngoingLegend: string;
    timelineOngoingAxis: string;
    timelineOngoingTitle: string;
    timelineToday: string;
    timelineHint: string;
    timelineClickDetail: string;
    timelineWaitDuration: (days: number) => string;
    timelineOngoingDuration: (days: number) => string;
    faqHeading: string;
    faqItems: Array<{ q: string; a: string }>;
    dataSourcePrefix: string;
    updatedAt: (dateStr: string) => string;
    unofficialNote: string;
  };
  moons: Record<MoonVariantId, MoonCopy>;
}

const en: Dictionary = {
  meta: {
    pageTitle: 'Gemini Reset — Did Google Reset Quota Today?',
    skipToContent: 'Skip to main content',
  },
  hud: {
    brand: 'Gemini Reset',
    moonsCountLabel: (count) => `${count} Power Moons collected`,
    switchToDay: 'Switch to Cloud Kingdom (Day)',
    switchToNight: 'Switch to Moon Kingdom (Night)',
    dayName: 'Cloud Kingdom',
    nightName: 'Moon Kingdom',
    langToggleAria: 'Switch language to Simplified Chinese',
    langButton: '中文',
  },
  loading: {
    label: 'Loading quota reset status',
    caption: 'Scanning the Kingdom sky...',
  },
  error: {
    title: 'Could not reach the Odyssey',
    description: 'Failed to load quota reset history. Please try again in a moment.',
    retry: 'Retry',
  },
  live: {
    updatedLive: (timeStr) => `Live data · updated ${timeStr}`,
    snapshotNote: 'Offline snapshot (live source unreachable)',
    newResetToast: (count) =>
      count === 1
        ? 'A quota reset just landed — the page has been updated'
        : `${count} quota resets just landed — the page has been updated`,
    dismiss: 'Dismiss',
  },
  hero: {
    statusYes: 'RESET LANDED TODAY!',
    statusNo: 'NO RESET TODAY',
    statusPreview: 'PREVIEW · RESET TODAY!',
    utcToday: (dateStr) => `UTC ${dateStr}`,
    daysUnit: (days) => (days === 1 ? 'day' : 'days'),
    sinceLastReset: 'since last quota reset',
    resetTodayCaption: 'Fresh Gemini & Antigravity quota unlocked!',
    waitMoodFresh: 'Freshly refueled — build freely.',
    waitMoodNormal: 'Cruising in normal wait territory.',
    waitMoodThirsty: 'Quota tanks running low — eyes on X.',
    waitMoodDrought: 'Deep drought — surviving on Moon Kingdom air.',
    lastResetLine: (dateStr, moonName, percentile) =>
      `Last reset ${dateStr} (${moonName}) · Longer than ${percentile}% of past waits`,
    todayResetLine: (author, timeStr) => `Announced by @${author} · ${timeStr}`,
    wantResetButton: 'I want reset',
    wantResetAria: (count) => `I want reset — ${count} votes`,
    interactHint: 'Drag moon to spin · Tap to bounce',
    previewButton: 'Preview reset moon',
    exitPreviewButton: 'Back to live status',
    cyclePreviewColor: 'Next color',
    scrollToMoons: (count) => `${count} Collected Moons`,
    canvasAriaNoReset: 'Interactive 3D translucent ghostly-blue crystal moon indicating no reset today',
    canvasAriaReset: (moonName) => `Interactive 3D glowing ${moonName} Power Moon celebrating today's reset`,
    canvasAriaRecentReset: (moonName, days) =>
      `Interactive 3D glowing ${moonName} Power Moon from the reset ${days} ${days === 1 ? 'day' : 'days'} ago`,
  },
  collection: {
    heading: 'Collected Power Moons',
    galleryHeading: 'Moon field guide',
    subheading: (resetCount) =>
      `${resetCount} one-off resets so far — cycling through all 10 Super Mario Odyssey Kingdom colors.`,
    filterResetsOnly: (count) => `Moons (${count})`,
    filterAllEvents: (count) => `All + Policy (${count})`,
    moonNumber: (n) => `#${String(n).padStart(2, '0')}`,
    policyBadge: 'Limit / Policy',
    gapShort: (days) => `+${days}d`,
    firstResetTag: 'First Moon',
    openDetailAria: (label) => `Inspect ${label}`,
    scopeEveryone: 'Everyone',
    scopePaid: 'Paid tiers',
    toggleOpen: (count) => `Show ${count} Moons`,
    toggleClose: 'Hide Collection',
  },
  modal: {
    closeAria: 'Close moon details',
    resetTitle: (n, moonName) => `Moon #${String(n).padStart(2, '0')} · ${moonName}`,
    policyTitle: 'Policy / Limit Change',
    announcedAt: 'Announced',
    gapAfterPrev: 'Wait before this',
    scope: 'Scope',
    verification: 'Status',
    verificationCurated: 'Curated',
    verificationReviewed: 'Reviewed',
    verificationProvisional: 'Provisional',
    relatedPosts: 'Echo & follow-up posts',
    viewOriginalPost: 'Open original post on X',
    dragHint: 'Drag to spin in 3D',
    noGapFirst: 'First tracked reset',
    daysCount: (days) => `${days} ${days === 1 ? 'day' : 'days'}`,
  },
  log: {
    statResets: 'Total Moons',
    statAverage: 'Avg Wait',
    statLongest: 'Longest Drought',
    statTodayOdds: (weekdayShort) => `${weekdayShort} Share`,
    daysShort: (days) => `${days}d`,
    toggleOpen: 'Flight Log & Patterns',
    toggleClose: 'Hide Flight Log',
    weekdayHeading: 'Weekday Reset Share (UTC)',
    weekdayCaption: (todayWeekday, pct) =>
      `Historically, ${pct}% of resets landed on ${todayWeekday}.`,
    weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    gapsHeading: 'Wait Length Distribution',
    gapsCaption: (median, mean) => `Median ${median}d · Mean ${mean}d between resets`,
    bucketDays: (label) => `${label}d`,
    topWaitsHeading: 'Longest Droughts',
    timelineHeading: 'Wait Intervals Over Time',
    timelineCaption: (gapCount, hasOngoing) =>
      hasOngoing
        ? `${gapCount} chronological reset gaps plus the ongoing wait.`
        : `${gapCount} chronological gaps between consecutive resets.`,
    timelineAvgLabel: (mean) => `Avg ${mean}d`,
    timelineDroughtLegend: '20d+ drought',
    timelineOngoingLegend: 'Ongoing',
    timelineOngoingAxis: 'Now',
    timelineOngoingTitle: 'Current wait',
    timelineToday: 'Today',
    timelineHint: 'Hover a bar to inspect dates · Click a reset to open its moon',
    timelineClickDetail: 'Click to inspect moon',
    timelineWaitDuration: (days) => `Waited ${days}d`,
    timelineOngoingDuration: (days) => `${days}d so far`,
    faqHeading: 'Quick Notes',
    faqItems: [
      {
        q: 'What counts as a Power Moon (reset)?',
        a: 'Only confirmed one-off usage counter flushes by the Google / Antigravity team. Permanent rate-limit raises or policy posts are shown separately and excluded from wait stats.',
      },
      {
        q: 'Why is the moon ghostly crystal blue?',
        a: 'Just like already-collected moons in Super Mario Odyssey, a translucent ghostly-blue crystal moon appears once more than 3 days have passed since the last reset. When a reset drops, it lights up in the next solid Kingdom color and stays glowing for 3 days.',
      },
      {
        q: 'How are the 10 moon colors picked?',
        a: 'Each chronological quota reset cycles through the 10 official Kingdom Power Moon colors in order: Yellow, Green, Pink, Blue, Bronze, Orange, Purple, Cyan, Red, and Moonlight Gold.',
      },
    ],
    dataSourcePrefix: 'Data from',
    updatedAt: (dateStr) => `Updated ${dateStr}`,
    unofficialNote: 'Unofficial community status page · Not affiliated with Google or Nintendo.',
  },
  moons: {
    yellow: { name: 'Yellow Moon', kingdom: 'Cascade Kingdom' },
    green: { name: 'Green Moon', kingdom: 'Sand Kingdom' },
    pink: { name: 'Pink Moon', kingdom: 'Lake Kingdom' },
    blue: { name: 'Blue Moon', kingdom: 'Wooded Kingdom' },
    bronze: { name: 'Bronze Moon', kingdom: 'Metro Kingdom' },
    orange: { name: 'Orange Moon', kingdom: 'Snow Kingdom' },
    purple: { name: 'Purple Moon', kingdom: 'Seaside Kingdom' },
    cyan: { name: 'Cyan Moon', kingdom: 'Luncheon Kingdom' },
    red: { name: 'Red Moon', kingdom: "Bowser's Kingdom" },
    pale_gold: { name: 'Moonlight Gold', kingdom: 'Moon Kingdom' },
    ghost: { name: 'Ghostly Crystal', kingdom: 'Waiting for Reset' },
    multi: { name: 'Multi Moon', kingdom: 'Boss Reward ×3' },
    star: { name: 'Power Star', kingdom: 'Mushroom Kingdom' },
  },
};

const zh: Dictionary = {
  meta: {
    pageTitle: 'Gemini Reset — Google 今天重置额度了吗？',
    skipToContent: '跳到主要内容',
  },
  hud: {
    brand: 'Gemini Reset',
    moonsCountLabel: (count) => `已收集 ${count} 颗力量之月`,
    switchToDay: '切换到云之国（白昼）',
    switchToNight: '切换到月球国（星夜）',
    dayName: '云之国',
    nightName: '月球国',
    langToggleAria: '切换语言为英文',
    langButton: 'EN',
  },
  loading: {
    label: '正在读取额度重置状态',
    caption: '正在扫描王国天空...',
  },
  error: {
    title: '暂时联系不上奥德赛号',
    description: '额度重置数据加载失败，请稍后重试。',
    retry: '重新加载',
  },
  live: {
    updatedLive: (timeStr) => `实时数据 · 更新于 ${timeStr}`,
    snapshotNote: '离线快照（实时数据源暂时连不上）',
    newResetToast: (count) =>
      count === 1 ? '刚刚有一次额度重置，页面已更新' : `刚刚有 ${count} 次额度重置，页面已更新`,
    dismiss: '知道了',
  },
  hero: {
    statusYes: '今天重置了！',
    statusNo: '今天还没重置',
    statusPreview: '预览特效 · 今天重置了！',
    utcToday: (dateStr) => `UTC ${dateStr}`,
    daysUnit: () => '天',
    sinceLastReset: '距上次额度重置',
    resetTodayCaption: 'Gemini / Antigravity 新额度已到账，快去写代码！',
    waitMoodFresh: '刚满血复活，放心大胆地用。',
    waitMoodNormal: '还在常规等待区间，心态放平。',
    waitMoodThirsty: '额度见底中，随时盯着 X 等喜讯。',
    waitMoodDrought: '进入超级大旱期，在月球国靠空气续命。',
    lastResetLine: (dateStr, moonName, percentile) =>
      `上次重置 ${dateStr}（${moonName}）· 已超过历史上 ${percentile}% 的等待`,
    todayResetLine: (author, timeStr) => `由 @${author} 宣布 · ${timeStr}`,
    wantResetButton: 'I want reset',
    wantResetAria: (count) => `I want reset — 当前 ${count} 票`,
    interactHint: '拖动月亮可 3D 旋转 · 点击弹跳',
    previewButton: '预览重置月亮',
    exitPreviewButton: '返回实时状态',
    cyclePreviewColor: '换下一种色',
    scrollToMoons: (count) => `已收集的 ${count} 颗月亮`,
    canvasAriaNoReset: '可交互 3D 半透明幽灵蓝水晶月亮，表示今天尚未重置额度',
    canvasAriaReset: (moonName) => `可交互 3D 发光${moonName}，庆祝今天重置了额度`,
    canvasAriaRecentReset: (moonName, days) =>
      `可交互 3D 发光${moonName}，展示 ${days} 天前重置那天的力量之月`,
  },
  collection: {
    heading: '力量之月收集架',
    galleryHeading: '月亮图鉴',
    subheading: (resetCount) =>
      `累计 ${resetCount} 次一次性额度重置，按时间顺序在 10 种奥德赛王国月亮颜色中轮流点亮。`,
    filterResetsOnly: (count) => `只看月亮 (${count})`,
    filterAllEvents: (count) => `含额度政策 (${count})`,
    moonNumber: (n) => `#${String(n).padStart(2, '0')}`,
    policyBadge: '政策 / 上限调整',
    gapShort: (days) => `隔 ${days} 天`,
    firstResetTag: '首颗月亮',
    openDetailAria: (label) => `查看 ${label} 详情`,
    scopeEveryone: '全员',
    scopePaid: '付费档位',
    toggleOpen: (count) => `展开收集架 (${count})`,
    toggleClose: '收起收集架',
  },
  modal: {
    closeAria: '关闭月亮详情',
    resetTitle: (n, moonName) => `第 ${String(n).padStart(2, '0')} 颗 · ${moonName}`,
    policyTitle: '额度上限 / 政策变动',
    announcedAt: '发布时间',
    gapAfterPrev: '距上次间隔',
    scope: '覆盖范围',
    verification: '核验状态',
    verificationCurated: '人工核验',
    verificationReviewed: '已复核',
    verificationProvisional: '待进一步确认',
    relatedPosts: '相关转发与补充',
    viewOriginalPost: '前往 X 查看原帖',
    dragHint: '拖动可 3D 旋转欣赏',
    noGapFirst: '首次记录的重置',
    daysCount: (days) => `${days} 天`,
  },
  log: {
    statResets: '累计重置',
    statAverage: '平均间隔',
    statLongest: '最长旱期',
    statTodayOdds: (weekdayShort) => `${weekdayShort}历史占比`,
    daysShort: (days) => `${days} 天`,
    toggleOpen: '展开航行日志与历史规律',
    toggleClose: '收起航行日志',
    weekdayHeading: '星期分布（UTC）',
    weekdayCaption: (todayWeekday, pct) => `历史上 ${pct}% 的额度重置发生在${todayWeekday}。`,
    weekdaysShort: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    gapsHeading: '等待间隔分布',
    gapsCaption: (median, mean) => `中位间隔 ${median} 天 · 平均间隔 ${mean} 天`,
    bucketDays: (label) => `${label} 天`,
    topWaitsHeading: '历史最长旱期',
    timelineHeading: '等待间隔趋势（按时间）',
    timelineCaption: (gapCount, hasOngoing) =>
      hasOngoing
        ? `按重置时间顺序展示 ${gapCount} 次等待间隔，含当前进行中的等待。`
        : `按重置时间顺序展示全部 ${gapCount} 次相邻重置的等待天数。`,
    timelineAvgLabel: (mean) => `平均 ${mean} 天`,
    timelineDroughtLegend: '≥20 天旱期',
    timelineOngoingLegend: '当前等待',
    timelineOngoingAxis: '当前',
    timelineOngoingTitle: '当前等待中',
    timelineToday: '今天',
    timelineHint: '悬停查看每次间隔日期 · 点击历史柱条可打开对应力量之月',
    timelineClickDetail: '点击查看月亮',
    timelineWaitDuration: (days) => `等待 ${days} 天`,
    timelineOngoingDuration: (days) => `已等待 ${days} 天`,
    faqHeading: '简要说明',
    faqItems: [
      {
        q: '什么事件会点亮一颗力量之月？',
        a: '仅记录 Google / Antigravity 官方确认的一次性额度清零重置。永久提额或政策公告会以「政策变动」单独列出，不计入重置次数与等待天数。',
      },
      {
        q: '为什么今天是半透明幽灵蓝水晶月亮？',
        a: '致敬《马里奥奥德赛》里已拿过的透明蓝月亮：当距离上次重置超过 3 天时，主角会切换为半透明幽灵蓝水晶态；一旦官方宣布重置，它会点亮成下一颗饱满发光的实体王国月亮，并在重置后的 3 天内持续展示。',
      },
      {
        q: '10 种颜色是如何轮流的？',
        a: '从历史第 1 次重置起，依次在奥德赛 10 种官方力量之月配色中循环：金黄、翠绿、桃粉、钴蓝、古铜、亮橙、亮紫、天青、朱红、淡白金。',
      },
    ],
    dataSourcePrefix: '数据来源',
    updatedAt: (dateStr) => `更新于 ${dateStr}`,
    unofficialNote: '非官方社区状态页 · 与 Google 及任天堂无官方关联。',
  },
  moons: {
    yellow: { name: '金黄月亮', kingdom: '瀑布国' },
    green: { name: '翠绿月亮', kingdom: '沙之国' },
    pink: { name: '桃粉月亮', kingdom: '湖之国' },
    blue: { name: '钴蓝月亮', kingdom: '森之国' },
    bronze: { name: '古铜月亮', kingdom: '都市国' },
    orange: { name: '亮橙月亮', kingdom: '雪之国' },
    purple: { name: '亮紫月亮', kingdom: '海滨国' },
    cyan: { name: '天青月亮', kingdom: '料理国' },
    red: { name: '朱红月亮', kingdom: '库巴国' },
    pale_gold: { name: '淡金月亮', kingdom: '月球国' },
    ghost: { name: '幽灵蓝水晶月', kingdom: '等待重置中' },
    multi: { name: '三重力量之月', kingdom: 'Boss 奖励 ×3' },
    star: { name: '力量之星', kingdom: '蘑菇王国' },
  },
};

const DICTIONARIES: Record<Locale, Dictionary> = { en, zh };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

export function formatShortDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  if (locale === 'zh') {
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth() + 1;
    const d = date.getUTCDate();
    return `${y}年${m}月${d}日`;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatMonthDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  return `${m}/${d}`;
}

export function formatDateTime(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

/** Local-time clock for "updated HH:MM" labels; falls back to the raw string. */
export function formatClock(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
