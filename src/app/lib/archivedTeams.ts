import "server-only";
import { cache } from "react";
import { supabaseAdmin } from "@/app/lib/supabase/supabaseAdmin";

/**
 * Archived teams are invisible on the public site (owner rule, 2026-11-29).
 *
 * - An archived team (teams.deleted_at set) never appears: no team page, no
 *   list entry, no standings row, no roster, no team name next to a player.
 * - Any match with an archived team on either side is hidden from every list
 *   and its /matches/[id] page 404s.
 * - Where a slot cannot simply disappear (a knockout bracket spot), the team
 *   is printed as ARCHIVED_TEAM_LABEL, with no logo and no link.
 * - Numbers are NOT recomputed: other teams keep the points they won against
 *   an archived team, and player totals keep those matches' stats.
 *
 * The admin dashboard is unaffected; it reads its own data.
 * Archiving/restoring a team calls revalidateArchivedTeamSurfaces().
 */

export const ARCHIVED_TEAM_LABEL = "Διαγραμμένη ομάδα";

/** Ids of every archived team. Deduped per request; pages are ISR so this
 *  runs once per regeneration (a few dozen rows). Throws on error so a failed
 *  read can never "fail open" and render archived teams. */
export const getArchivedTeamIds = cache(async (): Promise<Set<number>> => {
  const { data, error } = await supabaseAdmin
    .from("teams")
    .select("id")
    .not("deleted_at", "is", null)
    .range(0, 9999);
  if (error) throw new Error(`getArchivedTeamIds: ${error.message}`);
  return new Set((data ?? []).map((r) => Number(r.id)));
});

type TeamPair = {
  team_a_id?: number | string | null;
  team_b_id?: number | string | null;
};

export function isArchivedTeam(id: number | string | null | undefined, archived: Set<number>) {
  return id != null && archived.has(Number(id));
}

/** True when either side of the match is an archived team. */
export function involvesArchivedTeam(m: TeamPair, archived: Set<number>) {
  return isArchivedTeam(m.team_a_id, archived) || isArchivedTeam(m.team_b_id, archived);
}

/** Drops every match that has an archived team on either side. */
export function withoutArchivedMatches<T extends TeamPair>(rows: T[] | null | undefined, archived: Set<number>): T[] {
  return (rows ?? []).filter((m) => !involvesArchivedTeam(m, archived));
}

/** Drops rows whose `team_id` is an archived team (standings, tournament_teams, …). */
export function withoutArchivedTeamRows<T extends { team_id?: number | string | null }>(
  rows: T[] | null | undefined,
  archived: Set<number>,
): T[] {
  return (rows ?? []).filter((r) => !isArchivedTeam(r.team_id, archived));
}

/** Drops team rows (`id` = team id) that are archived. */
export function withoutArchivedTeams<T extends { id: number | string }>(
  rows: T[] | null | undefined,
  archived: Set<number>,
): T[] {
  return (rows ?? []).filter((t) => !isArchivedTeam(t.id, archived));
}

/** Adds a SQL filter excluding matches that touch an archived team, for
 *  queries that page or count on the server (filtering afterwards would leave
 *  pages short and counts wrong). Matches with an empty side (TBD) are kept:
 *  a plain NOT IN would drop them, since NULL NOT IN (…) is not true. */
export function excludeArchivedMatchesInQuery<Q extends { or: (filters: string) => Q }>(
  query: Q,
  archived: Set<number>,
  columns: { a: string; b: string } = { a: "team_a_id", b: "team_b_id" },
): Q {
  if (archived.size === 0) return query;
  const list = `(${[...archived].join(",")})`;
  const side = (col: string) => `or(${col}.is.null,${col}.not.in.${list})`;
  return query.or(`and(${side(columns.a)},${side(columns.b)})`);
}
