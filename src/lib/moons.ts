import { isResetEvent, sortEventsAsc } from './stats';
import type { ResetEvent } from './types';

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
    baseHex: '#FFE510',
    emissiveHex: '#FFB000',
    glowHex: '#FFF08A',
    accentHex: '#E09600',
    tintHex: '#FFF8D1',
    isGhost: false,
    kind: 'moon',
    metalness: 0.35,
  },
  {
    id: 'green',
    order: 1,
    baseHex: '#45F054',
    emissiveHex: '#0FC44B',
    glowHex: '#8CFFB2',
    accentHex: '#0F9E42',
    tintHex: '#D8FFE6',
    isGhost: false,
    kind: 'moon',
  },
  {
    id: 'pink',
    order: 2,
    baseHex: '#FF57AE',
    emissiveHex: '#E62E95',
    glowHex: '#FFADDD',
    accentHex: '#CC237E',
    tintHex: '#FFE0F2',
    isGhost: false,
    kind: 'moon',
  },
  {
    id: 'blue',
    order: 3,
    baseHex: '#3284FF',
    emissiveHex: '#0F5CE6',
    glowHex: '#8CC6FF',
    accentHex: '#155ED6',
    tintHex: '#DBEEFF',
    isGhost: false,
    kind: 'moon',
  },
  {
    id: 'bronze',
    order: 4,
    baseHex: '#D98549',
    emissiveHex: '#B85D14',
    glowHex: '#FFCA8A',
    accentHex: '#A65310',
    tintHex: '#FFE9D1',
    isGhost: false,
    kind: 'moon',
    metalness: 0.75,
    roughness: 0.12,
    emissiveIntensity: 0.16,
  },
  {
    id: 'orange',
    order: 5,
    baseHex: '#FF8618',
    emissiveHex: '#E04D00',
    glowHex: '#FFBA7A',
    accentHex: '#CC4B00',
    tintHex: '#FFE4CC',
    isGhost: false,
    kind: 'moon',
  },
  {
    id: 'purple',
    order: 6,
    baseHex: '#A461FF',
    emissiveHex: '#7A24E6',
    glowHex: '#DBB0FF',
    accentHex: '#7323CC',
    tintHex: '#F0E0FF',
    isGhost: false,
    kind: 'moon',
  },
  {
    id: 'cyan',
    order: 7,
    baseHex: '#23EDF3',
    emissiveHex: '#00B3C7',
    glowHex: '#96FAFF',
    accentHex: '#0799A8',
    tintHex: '#D6FDFF',
    isGhost: false,
    kind: 'moon',
  },
  {
    id: 'red',
    order: 8,
    baseHex: '#FF3746',
    emissiveHex: '#D9142B',
    glowHex: '#FF94A1',
    accentHex: '#C2182B',
    tintHex: '#FFDCE0',
    isGhost: false,
    kind: 'moon',
  },
  {
    id: 'pale_gold',
    order: 9,
    baseHex: '#FFF1B4',
    emissiveHex: '#E5C963',
    glowHex: '#FFFCE0',
    accentHex: '#B89B32',
    tintHex: '#FFFCEB',
    isGhost: false,
    kind: 'moon',
    metalness: 0.2,
    roughness: 0.27,
    emissiveIntensity: 0.22,
  },
] as const;

/**
 * Translucent ghostly-blue crystal Power Moon — represents "No reset today".
 */
export const GHOST_CRYSTAL_MOON: OdysseyMoonSpec = {
  id: 'ghost',
  order: -1,
  baseHex: '#67DFFF',
  emissiveHex: '#2C90FF',
  glowHex: '#C7F2FF',
  accentHex: '#2566CE',
  tintHex: '#E3F7FF',
  isGhost: true,
  kind: 'ghost',
};

/**
 * Multi Moon — the big triple moon dropped by bosses (worth 3 moons).
 */
export const MULTI_MOON: OdysseyMoonSpec = {
  id: 'multi',
  order: -2,
  baseHex: '#FFDE13',
  emissiveHex: '#FFA800',
  glowHex: '#FFF3A0',
  accentHex: '#D98E00',
  tintHex: '#FFF8D1',
  isGhost: false,
  kind: 'multi',
  metalness: 0.48,
  roughness: 0.13,
  emissiveIntensity: 0.48,
};

/**
 * Power Star — what Multi Moons turn into in the Mushroom Kingdom.
 */
export const POWER_STAR: OdysseyMoonSpec = {
  id: 'star',
  order: -3,
  baseHex: '#FFD519',
  emissiveHex: '#FF9D00',
  glowHex: '#FFF4A8',
  accentHex: '#D48A00',
  tintHex: '#FFF7CC',
  isGhost: false,
  kind: 'star',
  metalness: 0.4,
  roughness: 0.15,
  emissiveIntensity: 0.32,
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
