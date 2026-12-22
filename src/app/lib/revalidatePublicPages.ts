import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

/** unstable_cache tag for the Γενική Κατάταξη points compute. Kept here (not
 *  imported from points.ts) so this module stays dependency-free; the value
 *  must match GENIKI_KATATAXI_CACHE_TAG in geniki-katataxi/points.ts. */
const GENIKI_KATATAXI_TAG = "geniki-katataxi";

/** unstable_cache tag for the home-page season recap. Must match
 *  SEASON_RECAP_CACHE_TAG in home/seasonRecap.ts. */
const SEASON_RECAP_TAG = "season-recap";

/**
 * Central ISR invalidation for the public site.
 *
 * Public pages are ISR-cached (home 300s, matches/tournaments/teams 60s, …).
 * Those windows are the fallback, not the contract: any admin mutation that
 * changes match/tournament/stats data must call one of these so the public
 * pages regenerate on the next request instead of serving a stale snapshot.
 */

/** Every public surface that renders a specific match's data. */
export function revalidateMatchSurfaces(match: {
  id: number | string;
  tournament_id?: number | null;
  team_a_id?: number | null;
  team_b_id?: number | null;
  /** pass when a PATCH moved the match to different teams */
  previous_team_ids?: Array<number | null | undefined>;
}) {
  revalidatePath("/");
  revalidatePath("/matches");
  revalidatePath(`/matches/${match.id}`);
  revalidateStandingsSurfaces();
  revalidatePath("/paiktes");
  if (match.tournament_id != null) revalidateTournamentSurfaces(match.tournament_id);
  const teamIds = new Set(
    [match.team_a_id, match.team_b_id, ...(match.previous_team_ids ?? [])].filter(
      (t): t is number => t != null
    )
  );
  for (const teamId of teamIds) revalidatePath(`/OMADA/${teamId}`);
}

/**
 * Γενική Κατάταξη surfaces. /geniki-katataxi is a static ISR page reading the
 * stored season_team_standings rows, so the path call regenerates it; the tags
 * drop the cached unscoped points compute (recap) and anything else keyed on it.
 * Call AFTER refreshActiveSeasonStandings() so the regenerated page sees the
 * fresh rows.
 */
export function revalidateStandingsSurfaces() {
  revalidatePath("/geniki-katataxi");
  revalidateTag(GENIKI_KATATAXI_TAG, "max");
  revalidateTag(SEASON_RECAP_TAG, "max");
}

/**
 * Everything that depends on WHICH season is active or on a season's stored
 * snapshot: called after closing / re-snapshotting / re-activating a season,
 * and after a tournament moves between seasons. The active pointer itself is
 * not cached (lib/seasons.ts reads it per request; the pages are ISR), so
 * this is purely path revalidation.
 */
export function revalidateSeasonSurfaces(...labels: string[]) {
  revalidateStandingsSurfaces();
  for (const p of ["/", "/paiktes", "/OMADES", "/matches", "/tournaments", "/seasons", "/sitemap.xml"]) {
    revalidatePath(p);
  }
  // Per-entity live routes: after a close every cached team/tournament page
  // must re-render. The "page" form drops every cached instance of the route.
  revalidatePath("/OMADA/[id]", "page");
  // The tournament page is a layout with tab pages inside the route group
  // "(tabs)" (/tournaments/[id], /matches, /players, /teams), next to the
  // older /v2 and /v2-dark pages: the "layout" form of the [id] segment drops
  // every cached page under it, tabs and variants alike.
  revalidatePath("/tournaments/[id]", "layout");
  revalidateAllMatchPages();
  // Archive routes: the touched hubs, plus every nested archive page (they
  // read the stored snapshot that a re-snapshot just rewrote).
  for (const label of labels) revalidatePath(`/seasons/${encodeURIComponent(label)}`);
  for (const p of [
    "/seasons/[season]/katataxi",
    "/seasons/[season]/teams/[id]",
    "/seasons/[season]/tournaments/[id]",
  ]) {
    revalidatePath(p, "page");
  }
}

/**
 * Every cached match page. A match page also prints things that belong to other
 * rows: both teams' names, the tournament, the score of a tie's first leg, the
 * players' season numbers. So one edit can change several of them, and they are
 * dropped together; each is rebuilt on its next visit.
 */
function revalidateAllMatchPages() {
  revalidatePath("/matches/[id]", "page");
}

/**
 * The tournament detail routes: the page's tabs (each tab is a page of its own,
 * cached on its own, and all of them draw the shared header with its counts and
 * next-matches strip) and the older /v2 and /v2-dark variants.
 */
export function revalidateTournamentSurfaces(tournamentId: number | string) {
  revalidatePath("/tournaments");
  revalidatePath(`/tournaments/${tournamentId}`);
  revalidatePath(`/tournaments/${tournamentId}/matches`);
  revalidatePath(`/tournaments/${tournamentId}/players`);
  revalidatePath(`/tournaments/${tournamentId}/teams`);
  revalidatePath(`/tournaments/${tournamentId}/v2`);
  revalidatePath(`/tournaments/${tournamentId}/v2-dark`);
  // Tournament saves and progression also edit matches (teams, dates).
  revalidateAllMatchPages();
}

/** unstable_cache tag on loaders that print team names (players directory,
 *  player profiles). Must match the tags in paiktes/data.ts and
 *  paiktes/profileLoader.ts. */
const ARCHIVED_TEAMS_TAG = "archived-teams";

/**
 * A team was archived or restored. Archived teams and every match they played
 * are invisible publicly (lib/archivedTeams.ts), so almost every public page
 * changes: the same sweep as a season change, plus the player caches.
 */
export function revalidateArchivedTeamSurfaces(teamId: number | string, seasonLabel?: string | null) {
  revalidateSeasonSurfaces(...(seasonLabel ? [seasonLabel] : []));
  revalidateTag(ARCHIVED_TEAMS_TAG, "max");
  revalidatePath(`/OMADA/${teamId}`);
}

/** Surfaces that render player aggregate stats (leaderboards, home top players). */
export function revalidatePlayerStatSurfaces() {
  revalidatePath("/");
  revalidatePath("/paiktes");
}

/** Surfaces that render a team's name/logo/score prominently. Tournament pages
 *  also show team names but are left to their 60s ISR window. */
export function revalidateTeamSurfaces(teamId: number | string) {
  revalidatePath(`/OMADA/${teamId}`);
  revalidatePath("/OMADES");
  revalidatePath("/");
  revalidateAllMatchPages();
  revalidateStandingsSurfaces();
}

/**
 * An article was created, edited, (un)published or deleted. All article pages
 * go together: each links to its neighbours and to recent articles.
 */
export function revalidateArticleSurfaces() {
  revalidatePath("/"); // home + navbar news sections
  revalidatePath("/articles");
  revalidatePath("/article/[slug]", "page");
}

/** An announcement was created, edited or deleted. */
export function revalidateAnnouncementSurfaces() {
  revalidatePath("/"); // home + navbar news sections
  revalidatePath("/articles");
  revalidatePath("/announcement/[id]", "page");
}
