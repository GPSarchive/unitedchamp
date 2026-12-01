// app/dashboard/xaraktiristika/data.ts — «Χαρακτηριστικά»
// SERVER: everything the badge dashboard needs for the ACTIVE season — the
// season's teams and squads, each player's numbers (for the automatic tiers)
// and the badges given by hand.

import "server-only";

import { fetchAllRows, fetchInBatches } from "@/app/lib/supabasePaging";
import { getActiveSeason } from "@/app/lib/seasons";
import { loadManualBadges } from "@/app/lib/badges/load";
import { STAT_COLUMNS, toTuple, type StatColumns } from "@/app/preview/paiktes-v2/data";
import type { StatTuple } from "@/app/preview/paiktes-v2/model";

export type BadgeTeam = { id: number; name: string; logo: string | null };
export type BadgePlayer = {
  id: number;
  first: string;
  last: string;
  /** The season's teams the player is in the squad of (by name). */
  teamIds: number[];
  /** Active-season numbers; null = no appearances this season. */
  stats: StatTuple | null;
  /** Hand-given badge keys this season. */
  manual: string[];
};
export type BadgesDashboardData = {
  /** null = no active season (nothing can be given). */
  season: { label: string; display: string } | null;
  teams: BadgeTeam[];
  players: BadgePlayer[];
  /** The player_badges table is not there yet (migration not run). */
  tableMissing: boolean;
};

type TeamRow = { id: number; name: string | null; logo: string | null; deleted_at: string | null };
type RosterRow = { player_id: number; team_id: number };
type PlayerRow = {
  id: number;
  first_name: string | null;
  last_name: string | null;
  deleted_at: string | null;
  is_dummy: boolean | null;
};
type StatsRow = StatColumns & { player_id: number };

export async function loadBadgesDashboard(): Promise<BadgesDashboardData> {
  const active = await getActiveSeason();
  if (!active) return { season: null, teams: [], players: [], tableMissing: false };

  const [teamRows, statsRows, manual] = await Promise.all([
    fetchAllRows<TeamRow>("teams", "id, name, logo, deleted_at", "id", { column: "season_label", value: active.label }),
    fetchAllRows<StatsRow>("player_season_stats", `player_id, ${STAT_COLUMNS}`, "player_id", {
      column: "season_label",
      value: active.label,
    }),
    loadManualBadges(active.label),
  ]);

  const teams: BadgeTeam[] = teamRows
    .filter((t) => t.deleted_at == null)
    .map((t) => ({ id: t.id, name: (t.name ?? "").trim() || `Ομάδα #${t.id}`, logo: t.logo }))
    .sort((a, b) => a.name.localeCompare(b.name, "el"));

  const rosterRows = await fetchInBatches<RosterRow>(
    "player_teams",
    "team_id",
    teams.map((t) => t.id),
    "player_id, team_id",
  );
  const teamIdsByPlayer = new Map<number, number[]>();
  for (const r of rosterRows) {
    const list = teamIdsByPlayer.get(r.player_id) ?? [];
    if (!list.includes(r.team_id)) list.push(r.team_id);
    teamIdsByPlayer.set(r.player_id, list);
  }
  const statsByPlayer = new Map(statsRows.map((r) => [r.player_id, toTuple(r)] as const));

  // Everyone this season concerns: the squads, anyone with numbers, anyone
  // already holding a badge (so a badge never hides from the page).
  const ids = new Set<number>([...teamIdsByPlayer.keys(), ...statsByPlayer.keys(), ...(manual?.keys() ?? [])]);
  const playerRows = await fetchInBatches<PlayerRow>(
    "player",
    "id",
    [...ids],
    "id, first_name, last_name, deleted_at, is_dummy",
  );

  const teamName = new Map(teams.map((t) => [t.id, t.name] as const));
  const players: BadgePlayer[] = playerRows
    .filter((p) => !p.is_dummy && (p.deleted_at == null || manual?.has(p.id)))
    .map((p) => ({
      id: p.id,
      first: (p.first_name ?? "").trim(),
      last: (p.last_name ?? "").trim(),
      teamIds: (teamIdsByPlayer.get(p.id) ?? []).sort((a, b) =>
        (teamName.get(a) ?? "").localeCompare(teamName.get(b) ?? "", "el"),
      ),
      stats: statsByPlayer.get(p.id) ?? null,
      manual: manual?.get(p.id) ?? [],
    }))
    .sort((a, b) => `${a.last} ${a.first}`.localeCompare(`${b.last} ${b.first}`, "el"));

  return {
    season: { label: active.label, display: active.display_label ?? active.label },
    teams,
    players,
    tableMissing: manual === null,
  };
}
