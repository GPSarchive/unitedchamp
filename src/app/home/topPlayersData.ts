// Server-only data for the home page's top players (TopPlayersStage): the
// ACTIVE season's pre-computed player_season_stats rows, top three per
// category, each with the player's primary team for that season and the six
// season numbers the big card prints (active season only, never career sums).
// An archived team is never printed (lib/archivedTeams.ts).
import "server-only";

import { supabaseAdmin } from "@/app/lib/supabase/supabaseAdmin";
import { getActiveSeasonCached, NO_SEASON } from "@/app/lib/seasonScope";
import { STAT_COLUMNS, toTuple, type StatColumns } from "@/app/preview/paiktes-v2/data";
import type { DirectoryTeam, StatTuple } from "@/app/preview/paiktes-v2/model";

export type CategoryKey = "goals" | "assists" | "mvp" | "best_gk";

export type BoardRow = {
  id: number;
  first: string;
  last: string;
  /** Raw stored value; the card resolves it (as /paiktes does). */
  photo: string | null;
  team: DirectoryTeam | null;
  /** Active-season numbers for the card. */
  stats: StatTuple;
  /** The category's deciding number. */
  value: number;
  /** Competition rank: equal tally AND equal matches share a place. */
  rank: number;
};

export type Board = { key: CategoryKey; rows: BoardRow[] };

export type TopPlayersBoardData = { seasonLabel: string | null; boards: Board[] };

const PER_CATEGORY = 3;

const COLUMN: Record<CategoryKey, "goals" | "assists" | "mvp_count" | "best_gk_count"> = {
  goals: "goals",
  assists: "assists",
  mvp: "mvp_count",
  best_gk: "best_gk_count",
};

const SELECT = `player_id, primary_team_id, ${STAT_COLUMNS},
  player:player_id(id, first_name, last_name, photo, deleted_at),
  team:primary_team_id(id, name, logo, deleted_at)`;

async function topBy(seasonLabel: string, key: CategoryKey): Promise<BoardRow[]> {
  const column = COLUMN[key];
  const { data, error } = await supabaseAdmin
    .from("player_season_stats")
    .select(SELECT)
    .eq("season_label", seasonLabel)
    .gt(column, 0)
    .order(column, { ascending: false })
    .order("matches", { ascending: true }) // same tally in less football ranks higher
    .limit(PER_CATEGORY * 2);
  if (error) console.error(`[home/top-players] ${key}:`, error.message);

  // Skip soft-deleted players, then trim to three.
  const rows: BoardRow[] = (data ?? [])
    .filter((r: any) => !r.player?.deleted_at)
    .slice(0, PER_CATEGORY)
    .map((r: any) => {
      const p = r.player ?? {};
      const team = r.team && !r.team.deleted_at ? r.team : null;
      return {
        id: r.player_id as number,
        first: (p.first_name ?? "") as string,
        last: (p.last_name ?? "") as string,
        photo: (p.photo ?? null) as string | null,
        team: team ? { id: team.id as number, name: (team.name ?? "") as string, logo: (team.logo ?? null) as string | null } : null,
        stats: toTuple(r as StatColumns),
        value: (r[column] ?? 0) as number,
        rank: 0,
      };
    });

  // 1, 2, 2 … — the order already puts fewer matches first on equal tallies.
  rows.forEach((row, i) => {
    const prev = rows[i - 1];
    row.rank = prev && prev.value === row.value && prev.stats[0] === row.stats[0] ? prev.rank : i + 1;
  });
  return rows;
}

export async function loadTopPlayersBoard(): Promise<TopPlayersBoardData> {
  const season = await getActiveSeasonCached();
  const label = season?.label ?? NO_SEASON;
  const keys: CategoryKey[] = ["goals", "assists", "mvp", "best_gk"];
  const lists = await Promise.all(keys.map((k) => topBy(label, k)));
  return {
    seasonLabel: season?.label ?? null,
    boards: keys.map((key, i) => ({ key, rows: lists[i] })),
  };
}
