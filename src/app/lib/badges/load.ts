// SERVER: the hand-given badges of one season (table player_badges,
// migrations/add-player-badges.sql), for the public profile loaders and the
// dashboard. The automatic tier badges are not stored: catalog.ts computes
// them from the season's numbers.
//
// Read with the service role (the table is admin-only under RLS). A missing
// table (migration not run) reads as "no badges", so a decoration never breaks
// a public page; any other read error is thrown so the caller's cache does
// not keep a wrong empty answer.

import "server-only";

import { supabaseAdmin } from "@/app/lib/supabase/supabaseAdmin";
import { fetchAllRows } from "@/app/lib/supabasePaging";
import { isManualBadgeKey } from "./catalog";

/** Cache tag of every cached read that carries badges; the dashboard expires it on each write. */
export const PLAYER_BADGES_TAG = "player-badges";

export const BADGES_TABLE = "player_badges";

export function isMissingTable(err: { code?: string; message?: string }) {
  return (
    err.code === "42P01" ||
    err.code === "PGRST205" ||
    /does not exist|could not find the table/i.test(err.message ?? "")
  );
}

type BadgeRow = { id: number; player_id: number; badge: string };

/**
 * player id → hand-given badge keys in `seasonLabel` (only players with at
 * least one). Pass `playerId` to read one player only. null = the table does
 * not exist yet.
 */
export async function loadManualBadges(
  seasonLabel: string,
  playerId?: number,
): Promise<Map<number, string[]> | null> {
  let rows: BadgeRow[];
  if (playerId != null) {
    const { data, error } = await supabaseAdmin
      .from(BADGES_TABLE)
      .select("id, player_id, badge")
      .eq("season_label", seasonLabel)
      .eq("player_id", playerId);
    if (error) {
      if (isMissingTable(error)) return null;
      throw new Error(`Failed reading ${BADGES_TABLE}: ${error.message}`);
    }
    rows = (data ?? []) as BadgeRow[];
  } else {
    // A plain probe first: fetchAllRows turns every error into a message-only
    // Error, which loses the code that tells a missing table apart.
    const probe = await supabaseAdmin.from(BADGES_TABLE).select("id").limit(1);
    if (probe.error) {
      if (isMissingTable(probe.error)) return null;
      throw new Error(`Failed reading ${BADGES_TABLE}: ${probe.error.message}`);
    }
    rows = await fetchAllRows<BadgeRow>(BADGES_TABLE, "id, player_id, badge", "id", {
      column: "season_label",
      value: seasonLabel,
    });
  }

  const out = new Map<number, string[]>();
  for (const row of rows) {
    if (!isManualBadgeKey(row.badge)) continue; // a badge no longer in the catalog: unshown
    const list = out.get(row.player_id) ?? [];
    list.push(row.badge);
    out.set(row.player_id, list);
  }
  return out;
}

/**
 * For public pages: the same map, but a missing table or a read error gives
 * none (logged) instead of breaking the page — the automatic tiers still show.
 */
export async function loadManualBadgesSafe(seasonLabel: string, playerId?: number): Promise<Map<number, string[]>> {
  try {
    return (await loadManualBadges(seasonLabel, playerId)) ?? new Map();
  } catch (err) {
    console.error("[badges] read failed, showing automatic badges only:", err instanceof Error ? err.message : err);
    return new Map();
  }
}
