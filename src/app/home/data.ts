// Home-page data layer.
//
// Everything the home page needs to render is fetched and shaped here.
// The page itself just calls `loadHomeData()` and hands the result to components.
//
// Each fetcher is small, single-purpose, and independently importable —
// e.g. a future admin tool or API route can reuse them without dragging
// the page along.

import { cache } from "react";
import { supabaseAdmin } from "@/app/lib/supabase/supabaseAdmin";
import { getActiveScope, NO_SEASON } from "@/app/lib/seasonScope";
import { fetchRecentNewsCount } from "@/app/lib/fetchRecentNewsCount";
import {
  excludeArchivedMatchesInQuery,
  getArchivedTeamIds,
  withoutArchivedMatches,
  withoutArchivedTeamRows,
} from "@/app/lib/archivedTeams";
import { MatchRowRaw, CalendarEvent, normalizeTeam } from "@/app/lib/types";
import { resolveImageUrl, ImageType } from "@/app/lib/image-config";
import type { Tournament } from "@/app/tournaments/useTournamentData";

import {
  parseIsoPreserveClock,
  toNaiveIso,
  partsToIso,
  addMinutesNaive,
} from "@/app/lib/datetime";

// ──────────────────────────────────────────────────────────────────────
// Fetchers
// ──────────────────────────────────────────────────────────────────────

// Matches from 60 days ago onwards, with team + tournament joins. Only the past
// is cut off (so the page does not carry every old match); there is no limit
// ahead, so a fixture shows as soon as it gets a date, however far away.
// Wrapped in `cache()` so multiple callers in the same request share one query.
//
// Paginated: PostgREST caps every response at ~1000 rows, and with ascending
// date order the rows silently cut off would be the LATEST — upcoming fixtures
// vanishing from the calendar with no error. Same fix as the tournament loader.
export const fetchMatchesWithTeams = cache(async () => {
  // Active season only: the calendar/recent strips never show archived matches.
  const { season, tournamentIds } = await getActiveScope();
  if (!season || tournamentIds.length === 0) return [] as MatchRowRaw[];

  const windowStart = new Date();
  windowStart.setDate(windowStart.getDate() - 60);

  const PAGE = 1000;
  const all: MatchRowRaw[] = [];
  for (let fromIdx = 0; ; fromIdx += PAGE) {
    const { data, error } = await supabaseAdmin
      .from("matches")
      .select(
        `
        id, match_date, team_a_id, team_b_id, team_a_score, team_b_score,
        status, stage_id, group_id, matchday, round,
        teamA:teams!matches_team_a_id_fkey (name, logo),
        teamB:teams!matches_team_b_id_fkey (name, logo),
        tournament:tournament_id (id, name, logo)
      `
      )
      .in("tournament_id", tournamentIds)
      .gte("match_date", windowStart.toISOString())
      .order("match_date", { ascending: true })
      .order("id", { ascending: true })
      .range(fromIdx, fromIdx + PAGE - 1);

    if (error) {
      console.error("[home/data] fetchMatchesWithTeams failed:", error.message);
      return [] as MatchRowRaw[];
    }
    all.push(...((data ?? []) as unknown as MatchRowRaw[]));
    if (!data || data.length < PAGE) break;
  }
  // Archived teams are invisible publicly (lib/archivedTeams.ts).
  return withoutArchivedMatches(all, await getArchivedTeamIds());
});

// Six most-recent tournaments, with team + match counts. Logos are permanent
// public URLs: this page is cached, so an expiring signed URL would break in it.
export const fetchTournaments = cache(async (): Promise<Tournament[]> => {
  const { season } = await getActiveScope();
  const { data, error } = await supabaseAdmin
    .from("tournaments")
    .select(
      `id, name, slug, format, season, logo, status, winner_team_id,
       tournament_teams(team_id), matches(team_a_id, team_b_id)`
    )
    .eq("season", season?.label ?? NO_SEASON)
    .order("id", { ascending: false })
    .limit(6);

  if (error) {
    console.error("[home/data] fetchTournaments failed:", error.message);
    return [];
  }

  // Counted here (not with count aggregates) so archived teams and their
  // matches are left out (lib/archivedTeams.ts).
  const archived = await getArchivedTeamIds();
  const withCounts = (data ?? []).map((t: any) => ({
    ...t,
    winner_team_id: archived.has(Number(t.winner_team_id)) ? null : t.winner_team_id,
    teams_count: withoutArchivedTeamRows(t.tournament_teams, archived).length,
    matches_count: withoutArchivedMatches(t.matches, archived).length,
    logo: resolveImageUrl(t.logo, ImageType.TOURNAMENT),
    tournament_teams: undefined,
    matches: undefined,
  }));

  return withCounts as Tournament[];
});

// Most-recent 20 matches of the ACTIVE season that have a video_url, with
// team logos resolved. Archived seasons' highlights live with their season.
export const fetchVideoMatches = cache(async () => {
  const { season, tournamentIds } = await getActiveScope();
  if (!season || tournamentIds.length === 0) return [];

  const archived = await getArchivedTeamIds();
  let videoQuery = supabaseAdmin
    .from("matches")
    .select(
      `
      id, video_url, match_date, created_at, team_a_score, team_b_score,
      teamA:teams!matches_team_a_id_fkey (name, logo),
      teamB:teams!matches_team_b_id_fkey (name, logo),
      tournament:tournament_id (name)
    `
    )
    .in("tournament_id", tournamentIds)
    .not("video_url", "is", null)
    .neq("video_url", "")
    // A match with no date is not shown on public pages.
    .not("match_date", "is", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(20);
  videoQuery = excludeArchivedMatchesInQuery(videoQuery, archived);
  const { data, error } = await videoQuery;

  if (error) {
    console.error("[home/data] fetchVideoMatches failed:", error.message);
    return [];
  }

  return (data ?? []).map((m: any) => {
    const a = normalizeTeam(m.teamA);
    const b = normalizeTeam(m.teamB);
    return {
      id: m.id,
      video_url: m.video_url,
      team_a_name: a?.name ?? null,
      team_b_name: b?.name ?? null,
      team_a_logo: a?.logo ? resolveImageUrl(a.logo, ImageType.TEAM) : null,
      team_b_logo: b?.logo ? resolveImageUrl(b.logo, ImageType.TEAM) : null,
      team_a_score: m.team_a_score ?? null,
      team_b_score: m.team_b_score ?? null,
      match_date: m.match_date ?? null,
      created_at: m.created_at ?? null,
      tournament_name: m.tournament?.name ?? null,
    };
  });
});

// ──────────────────────────────────────────────────────────────────────
// Mappers — pure functions that shape DB rows into UI-friendly events.
// ──────────────────────────────────────────────────────────────────────

function matchRowToEvent(m: MatchRowRaw): CalendarEvent | null {
  if (!m.match_date) return null;
  const a = normalizeTeam(m.teamA);
  const b = normalizeTeam(m.teamB);
  const startParts = parseIsoPreserveClock(m.match_date);
  if (!startParts) return null;
  const startIso = toNaiveIso(m.match_date);
  const endIso = partsToIso(addMinutesNaive(startParts, 50));

  const teamAScore = (m as any).team_a_score ?? null;
  const teamBScore = (m as any).team_b_score ?? null;
  const tournament = (m as any).tournament ?? null;

  return {
    id: String(m.id),
    title: `${a?.name ?? "Άγνωστο"} vs ${b?.name ?? "Άγνωστο"}`,
    start: startIso,
    end: endIso,
    all_day: false,
    teams: [a?.name ?? "Άγνωστο", b?.name ?? "Άγνωστο"],
    logos: [a?.logo ?? "/placeholder.png", b?.logo ?? "/placeholder.png"],
    status: (m as any).status ?? null,
    home_score: teamAScore,
    away_score: teamBScore,
    score:
      typeof teamAScore === "number" && typeof teamBScore === "number"
        ? [teamAScore, teamBScore]
        : undefined,
    tournament_name: tournament?.name ?? null,
    tournament_logo: tournament?.logo
      ? resolveImageUrl(tournament.logo, ImageType.TOURNAMENT)
      : null,
    matchday: (m as any).matchday ?? null,
    round: (m as any).round ?? null,
  } as CalendarEvent;
}

function mapMatchesToEvents(rows: MatchRowRaw[]): CalendarEvent[] {
  return rows
    .map(matchRowToEvent)
    .filter((e): e is CalendarEvent => e !== null);
}

// ──────────────────────────────────────────────────────────────────────
// Aggregate — one call returns everything the home page needs.
// ──────────────────────────────────────────────────────────────────────

export async function loadHomeData() {
  const [rawMatches, tournaments, recentContentCount, videoMatches] =
    await Promise.all([
      fetchMatchesWithTeams(),
      fetchTournaments(),
      fetchRecentNewsCount(),
      fetchVideoMatches(),
    ]);

  return {
    events: mapMatchesToEvents(rawMatches),
    tournaments,
    recentContentCount,
    videoMatches,
  };
}
