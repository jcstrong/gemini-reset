import { isResetEvent, sortEventsAsc } from './stats';
import type { ComputedStats, ResetEvent } from './types';

/** Number of days after the latest reset during which its solid Power Moon stays displayed. */
export const RECENT_RESET_MOON_WINDOW_DAYS = 3;

export type MoonColorId =
  | 'yellow'
  | 'green'
  | 'pink'
  | 'blue'
  | 'bronze'
  | 'orange'
  | 'purple'
  | 'cyan'
  | 'red'
  | 'pale_gold';

export type MoonVariantId = MoonColorId | 'ghost' | 'multi' | 'star';

/** Which 3D model / shader the variant uses */
export type MoonKind = 'moon' | 'ghost' | 'multi' | 'star';

export interface OdysseyMoonSpec {
  id: MoonVariantId;
  /** Order 0..9 for the 10 Kingdom Power Moons; -1 for translucent ghostly crystal */
  order: number;
  /** Core saturated surface hex color */
  baseHex: string;
  /** Emissive inner glow hex */
  emissiveHex: string;
  /** Specular / fresnel halo hex */
  glowHex: string;
  /** Deeper shadow/accent hex for badges & pills */
  accentHex: string;
  /** Light tint for soft UI highlights */
  tintHex: string;
  /** Whether to render with translucent ghostly crystal shader */
  isGhost: boolean;
  /** 3D model: single moon, translucent collected moon, triple Multi Moon, or Power Star */
  kind: MoonKind;
  /** Studio highlight tuning (defaults: metalness 0.3, roughness 0.17, emissiveIntensity 0.28) */
  metalness?: number;
  roughness?: number;
  emissiveIntensity?: number;
}

/**
 * The 10 official Super Mario Odyssey Power Moon colors in Kingdom journey order.
 * Each chronological quota reset cycles through these 10 colors (`index % 10`).
 */
export const ODYSSEY_MOON_PALETTE: readonly OdysseyMoonSpec[] = [
  {
    id: 'yellow',
    order: 0,
    baseHex: '#FFF428',
    emissiveHex: '#F5CE00',
    glowHex: '#FFFFA8',
    accentHex: '#D1A600',
    tintHex: '#FFFDE0',
    isGhost: false,
    kind: 'moon',
    metalness: 0.25,
    roughness: 0.16,
    emissiveIntensity: 0.36,
  },
  {
    id: 'green',
    order: 1,
    baseHex: '#56F572',
    emissiveHex: '#1FD65C',
    glowHex: '#B2FFBC',
    accentHex: '#18A84B',
    tintHex: '#E0FFE4',
    isGhost: false,
    kind: 'moon',
    metalness: 0.22,
    roughness: 0.16,
    emissiveIntensity: 0.34,
  },
  {
    id: 'pink',
    order: 2,
    baseHex: '#FA9692',
    emissiveHex: '#E3666A',
    glowHex: '#FFD6D4',
    accentHex: '#C7585E',
    tintHex: '#FFECEB',
    isGhost: false,
    kind: 'moon',
    metalness: 0.2,
    roughness: 0.18,
    emissiveIntensity: 0.3,
  },
  {
    id: 'blue',
    order: 3,
    baseHex: '#3E54FF',
    emissiveHex: '#1D32EB',
    glowHex: '#9EB0FF',
    accentHex: '#2032C9',
    tintHex: '#E0E6FF',
    isGhost: false,
    kind: 'moon',
    metalness: 0.26,
    roughness: 0.15,
    emissiveIntensity: 0.32,
  },
  {
    id: 'bronze',
    order: 4,
    baseHex: '#DC8660',
    emissiveHex: '#BA5C36',
    glowHex: '#FFD0B5',
    accentHex: '#A14E2E',
    tintHex: '#FFE9DC',
    isGhost: false,
    kind: 'moon',
    metalness: 0.38,
    roughness: 0.15,
    emissiveIntensity: 0.26,
  },
  {
    id: 'orange',
    order: 5,
    baseHex: '#F77A22',
    emissiveHex: '#DC4F0A',
    glowHex: '#FFCA82',
    accentHex: '#C44A0C',
    tintHex: '#FFE6CC',
    isGhost: false,
    kind: 'moon',
    metalness: 0.26,
    roughness: 0.16,
    emissiveIntensity: 0.32,
  },
  {
    id: 'purple',
    order: 6,
    baseHex: '#C884FF',
    emissiveHex: '#9E4EEB',
    glowHex: '#ECCAFF',
    accentHex: '#843DCA',
    tintHex: '#F5E8FF',
    isGhost: false,
    kind: 'moon',
    metalness: 0.22,
    roughness: 0.16,
    emissiveIntensity: 0.32,
  },
  {
    id: 'cyan',
    order: 7,
    baseHex: '#4DE4EE',
    emissiveHex: '#1BB8CC',
    glowHex: '#B8FBFF',
    accentHex: '#1496A8',
    tintHex: '#E2FDFF',
    isGhost: false,
    kind: 'moon',
    metalness: 0.22,
    roughness: 0.15,
    emissiveIntensity: 0.34,
  },
  {
    id: 'red',
    order: 8,
    baseHex: '#FA3C34',
    emissiveHex: '#D91916',
    glowHex: '#FF9C91',
    accentHex: '#C21A18',
    tintHex: '#FFE0DC',
    isGhost: false,
    kind: 'moon',
    metalness: 0.26,
    roughness: 0.15,
    emissiveIntensity: 0.32,
  },
  {
    id: 'pale_gold',
    order: 9,
    baseHex: '#F8E6A0',
    emissiveHex: '#E0C062',
    glowHex: '#FFFCE2',
    accentHex: '#B89638',
    tintHex: '#FFFCEB',
    isGhost: false,
    kind: 'moon',
    metalness: 0.2,
    roughness: 0.2,
    emissiveIntensity: 0.3,
  },
] as const;

/**
 * Translucent ghostly-blue crystal Power Moon — represents "No reset today".
 */
export const GHOST_CRYSTAL_MOON: OdysseyMoonSpec = {
  id: 'ghost',
  order: -1,
  baseHex: '#6CE2FF',
  emissiveHex: '#2E96FF',
  glowHex: '#D0F6FF',
  accentHex: '#2668D2',
  tintHex: '#E8F9FF',
  isGhost: true,
  kind: 'ghost',
};

/**
 * Multi Moon — the big triple moon dropped by bosses (worth 3 moons).
 */
export const MULTI_MOON: OdysseyMoonSpec = {
  id: 'multi',
  order: -2,
  baseHex: '#FFE81C',
  emissiveHex: '#F5B000',
  glowHex: '#FFF8A8',
  accentHex: '#D48E00',
  tintHex: '#FFFBE0',
  isGhost: false,
  kind: 'multi',
  metalness: 0.32,
  roughness: 0.14,
  emissiveIntensity: 0.4,
};

/**
 * Power Star — what Multi Moons turn into in the Mushroom Kingdom.
 */
export const POWER_STAR: OdysseyMoonSpec = {
  id: 'star',
  order: -3,
  baseHex: '#FFF024',
  emissiveHex: '#F2BC00',
  glowHex: '#FFFFBA',
  accentHex: '#CFA000',
  tintHex: '#FFFCE0',
  isGhost: false,
  kind: 'star',
  metalness: 0.26,
  roughness: 0.14,
  emissiveIntensity: 0.38,
};

/** Every variant, in showcase order (10 Kingdom colors, then the special states). */
export const ALL_MOON_VARIANTS: readonly OdysseyMoonSpec[] = [
  ...ODYSSEY_MOON_PALETTE,
  GHOST_CRYSTAL_MOON,
  MULTI_MOON,
  POWER_STAR,
];

export function getMoonSpecById(id: MoonVariantId): OdysseyMoonSpec {
  if (id === 'ghost') return GHOST_CRYSTAL_MOON;
  if (id === 'multi') return MULTI_MOON;
  if (id === 'star') return POWER_STAR;
  return ODYSSEY_MOON_PALETTE.find((m) => m.id === id) ?? ODYSSEY_MOON_PALETTE[0];
}

export function getMoonSpecByResetIndex(zeroBasedChronologicalIndex: number): OdysseyMoonSpec {
  const len = ODYSSEY_MOON_PALETTE.length;
  const normalized = ((zeroBasedChronologicalIndex % len) + len) % len;
  return ODYSSEY_MOON_PALETTE[normalized];
}

export interface DecoratedResetEvent {
  event: ResetEvent;
  /** 1-based chronological number for reset events; null for policy/limit changes */
  resetNumber: number | null;
  /** Assigned Odyssey Power Moon color spec for resets; null for policy/limit changes */
  moon: OdysseyMoonSpec | null;
}

/**
 * Assigns each chronological quota reset a cycling Power Moon color from the 10-moon palette.
 * Returns events sorted newest-first for display, alongside a lookup map by event id.
 */
export function assignResetMoons(events: ResetEvent[]): {
  newestFirst: DecoratedResetEvent[];
  resetsNewestFirst: DecoratedResetEvent[];
  byId: Map<string, DecoratedResetEvent>;
  nextMoon: OdysseyMoonSpec;
} {
  const asc = sortEventsAsc(events);
  let resetCounter = 0;
  const byId = new Map<string, DecoratedResetEvent>();
  const decoratedAsc: DecoratedResetEvent[] = [];

  for (const event of asc) {
    if (isResetEvent(event)) {
      const moon = getMoonSpecByResetIndex(resetCounter);
      resetCounter += 1;
      const item: DecoratedResetEvent = {
        event,
        resetNumber: resetCounter,
        moon,
      };
      byId.set(event.id, item);
      decoratedAsc.push(item);
    } else {
      const item: DecoratedResetEvent = {
        event,
        resetNumber: null,
        moon: null,
      };
      byId.set(event.id, item);
      decoratedAsc.push(item);
    }
  }

  const newestFirst = [...decoratedAsc].reverse();
  const resetsNewestFirst = newestFirst.filter((d) => d.moon !== null);
  const nextMoon = getMoonSpecByResetIndex(resetCounter);

  return {
    newestFirst,
    resetsNewestFirst,
    byId,
    nextMoon,
  };
}

/**
 * Returns true if the hero stage should display the latest reset's solid Power Moon
 * instead of the translucent ghostly crystal moon: either a reset landed today (UTC),
 * or it has been at most 3 days since the last reset.
 */
export function shouldShowLastResetMoon(
  stats: Pick<ComputedStats, 'resetLandedTodayUtc' | 'lastReset' | 'daysSinceLast'>
): boolean {
  if (stats.resetLandedTodayUtc) return true;
  return stats.lastReset !== null && stats.daysSinceLast <= RECENT_RESET_MOON_WINDOW_DAYS;
}
