// Player badges («Χαρακτηριστικά»): every badge a player can hold this season.
//
// Three kinds:
//   · "tier"    — earned automatically from the ACTIVE season's numbers
//                 (player_season_stats). Five groups of three tiers; a player
//                 only gets the HIGHEST tier reached in each group
//                 (52 goals = «Nazario» alone, never «Finisher» as well).
//   · "special" — given by hand on /dashboard/xaraktiristika.
//   · "extra"   — given by hand on /dashboard/xaraktiristika.
//
// Everything is for the active season only: the automatic tiers read this
// season's row, and hand-given badges are stored per season (table
// player_badges, migrations/add-player-badges.sql), so nothing carries over
// when the season flips.
//
// Keys are what the database stores for the hand-given badges and what the
// UI keys its styling on (`data-badge`): lowercase latin, digits, `-`; never
// rename one that is in use. Labels and descriptions can change freely.
//
// Plain data (no React, no server imports): used by the server loaders, the
// dashboard's server actions and the client components alike.

import type { StatTuple } from "@/app/preview/paiktes-v2/model";

export type BadgeKind = "tier" | "special" | "extra";
export type BadgeTier = 1 | 2 | 3;

export type BadgeDef = {
  key: string;
  /** Printed name, as the owner wrote it. */
  label: string;
  /** One line in Greek: what earns it (tooltip, dashboard). */
  description: string;
  kind: BadgeKind;
  /** Only for kind "tier": the group and its tier (1 = lowest). */
  group?: TierGroupKey;
  tier?: BadgeTier;
};

// ───────────────────────────────────────────────────────────────────────
// Automatic tiers
// ───────────────────────────────────────────────────────────────────────

export type TierGroupKey = "goals" | "assists" | "mvp" | "goalkeeper" | "appearances";

type TierGroup = {
  key: TierGroupKey;
  /** Group name in the dashboard. */
  label: string;
  /** Position of the counted number in a StatTuple
   *  ([matches, wins, goals, assists, mvp, best_gk, yellow, red, blue]). */
  statIndex: number;
  /** Lowest tier first. `min` is reached at exactly that number (20 goals = «Finisher»). */
  tiers: readonly [TierStep, TierStep, TierStep];
};
type TierStep = { key: string; label: string; min: number; description: string };

export const TIER_GROUPS: readonly TierGroup[] = [
  {
    key: "goals",
    label: "Γκολ",
    statIndex: 2,
    tiers: [
      { key: "finisher", label: "Finisher", min: 20, description: "20+ γκολ τη σεζόν" },
      { key: "nazario", label: "Nazario", min: 50, description: "50+ γκολ τη σεζόν" },
      { key: "goal-machine", label: "Goal Machine", min: 80, description: "80+ γκολ τη σεζόν" },
    ],
  },
  {
    key: "assists",
    label: "Ασίστ",
    statIndex: 3,
    tiers: [
      { key: "creator", label: "Creator", min: 20, description: "20+ ασίστ τη σεζόν" },
      { key: "maestro", label: "Maestro", min: 50, description: "50+ ασίστ τη σεζόν" },
      { key: "magician", label: "Magician", min: 80, description: "80+ ασίστ τη σεζόν" },
    ],
  },
  {
    key: "mvp",
    label: "MVP",
    statIndex: 4,
    tiers: [
      { key: "rising-star", label: "Rising Star", min: 5, description: "5+ βραβεία MVP τη σεζόν" },
      { key: "super-star", label: "Super Star", min: 10, description: "10+ βραβεία MVP τη σεζόν" },
      { key: "goat", label: "GOAT", min: 20, description: "20+ βραβεία MVP τη σεζόν" },
    ],
  },
  {
    key: "goalkeeper",
    label: "Τερματοφύλακας",
    statIndex: 5,
    tiers: [
      { key: "number-1", label: "Number 1", min: 5, description: "5+ βραβεία καλύτερου τερματοφύλακα τη σεζόν" },
      { key: "the-wall", label: "The Wall", min: 10, description: "10+ βραβεία καλύτερου τερματοφύλακα τη σεζόν" },
      { key: "golden-glove", label: "Golden Glove", min: 20, description: "20+ βραβεία καλύτερου τερματοφύλακα τη σεζόν" },
    ],
  },
  {
    key: "appearances",
    label: "Συμμετοχές",
    statIndex: 0,
    tiers: [
      { key: "regular", label: "Regular", min: 20, description: "20+ συμμετοχές τη σεζόν" },
      { key: "veteran", label: "Veteran", min: 40, description: "40+ συμμετοχές τη σεζόν" },
      { key: "legend", label: "Legend", min: 60, description: "60+ συμμετοχές τη σεζόν" },
    ],
  },
];

// ───────────────────────────────────────────────────────────────────────
// Hand-given badges
// ───────────────────────────────────────────────────────────────────────

export const SPECIAL_BADGES = [
  { key: "hellas-international", label: "Hellas International", description: "Διεθνής με την Ελλάδα" },
  { key: "club-international", label: "Club International", description: "Διεθνής με την ομάδα" },
  { key: "champion-legacy", label: "Champion Legacy", description: "Κατέκτησε τίτλο την περασμένη σεζόν" },
  {
    key: "master-legacy",
    label: "Master Legacy",
    description: "Κατέκτησε χαρακτηριστικό 3ης κατηγορίας την περασμένη σεζόν",
  },
] as const;

export const EXTRA_BADGES = [
  { key: "the-leader", label: "The Leader", description: "Ηγετική φυσιογνωμία στο γήπεδο" },
  { key: "the-engine", label: "The Engine", description: "Τρομερά στοιχεία αντοχής και δύναμης" },
  {
    key: "game-changer",
    label: "Game Changer",
    description: "Με την είσοδό του έχει τρομερή επίδραση στο παιχνίδι και μπορεί να κάνει τη διαφορά",
  },
  { key: "messing", label: "Messing", description: "Τρομερά τεχνικά χαρακτηριστικά" },
  { key: "machine-gun", label: "Machine Gun", description: "Σκοράρει κατά ριπάς" },
  { key: "ibrah", label: "Ibrah", description: "Σκοράρει με μοναδικούς τρόπους" },
  { key: "man-of-steel", label: "Man of Steel", description: "Τρομερές αμυντικές επιδόσεις" },
  { key: "artista", label: "Artista", description: "Σπεσιαλίστας στα φάουλ" },
  { key: "bull", label: "Bull", description: "Πολύ δυναμικός παίκτης" },
  { key: "the-vision", label: "The Vision", description: "Οξυδερκής παίκτης με τρομερή διορατικότητα στο παιχνίδι" },
] as const;

export type ManualBadgeKey = (typeof SPECIAL_BADGES)[number]["key"] | (typeof EXTRA_BADGES)[number]["key"];

// ───────────────────────────────────────────────────────────────────────
// Lookup
// ───────────────────────────────────────────────────────────────────────

/** Every badge, in display order: tiers (group order), then special, then extra. */
export const ALL_BADGES: readonly BadgeDef[] = [
  ...TIER_GROUPS.flatMap((g) =>
    g.tiers.map((t, i) => ({
      key: t.key,
      label: t.label,
      description: t.description,
      kind: "tier" as const,
      group: g.key,
      tier: (i + 1) as BadgeTier,
    })),
  ),
  ...SPECIAL_BADGES.map((b) => ({ ...b, kind: "special" as const })),
  ...EXTRA_BADGES.map((b) => ({ ...b, kind: "extra" as const })),
];

const BY_KEY = new Map(ALL_BADGES.map((b) => [b.key, b] as const));
const ORDER = new Map(ALL_BADGES.map((b, i) => [b.key, i] as const));
const MANUAL_KEYS = new Set<string>([...SPECIAL_BADGES, ...EXTRA_BADGES].map((b) => b.key));

export function badgeDef(key: string): BadgeDef | null {
  return BY_KEY.get(key) ?? null;
}

/** A key the dashboard may store (special or extra; tiers are never stored). */
export function isManualBadgeKey(value: unknown): value is ManualBadgeKey {
  return typeof value === "string" && MANUAL_KEYS.has(value);
}

/**
 * The automatic badges for one season's numbers: the highest tier reached in
 * each group, in group order. No numbers (no appearances) = none.
 */
export function tierBadges(stats: StatTuple | null | undefined): string[] {
  if (!stats) return [];
  const out: string[] = [];
  for (const group of TIER_GROUPS) {
    const value = stats[group.statIndex] ?? 0;
    let best: string | null = null;
    for (const step of group.tiers) if (value >= step.min) best = step.key;
    if (best) out.push(best);
  }
  return out;
}

/**
 * Everything a player shows this season: automatic tiers from the active
 * season's numbers plus the hand-given badges, in catalog order. Unknown
 * hand-given keys (a badge since removed from the list) are dropped.
 */
export function seasonBadges(stats: StatTuple | null | undefined, manual: readonly string[] = []): string[] {
  const keys = new Set<string>(tierBadges(stats));
  for (const key of manual) if (MANUAL_KEYS.has(key)) keys.add(key);
  return [...keys].sort((a, b) => ORDER.get(a)! - ORDER.get(b)!);
}
