// The public face of loadTournamentIntoStore's payload: archived teams taken
// out (lib/archivedTeams.ts). The loader itself stays complete because the
// dashboard builder reads it too; only public pages pass their payload here.
import "server-only";

import { ARCHIVED_TEAM_LABEL } from "@/app/lib/archivedTeams";
import type { loadTournamentIntoStore } from "./loadTournamentIntoStore";
import type { Team } from "./useTournamentData";

type Payload = Awaited<ReturnType<typeof loadTournamentIntoStore>>;

export type PublicTournamentPayload = Payload & {
  /** «Διαγραμμένη ομάδα» stand-ins for archived teams, keyed by the archived
   *  team's id. They go into the client's id → team lookup ONLY, so a
   *  knockout slot or a player line can name something; they are never in
   *  `teams`, so no list, count, roster or link shows them. */
  placeholderTeams: Team[];
};

const placeholder = (id: number): Team => ({
  id,
  name: ARCHIVED_TEAM_LABEL,
  logo: "",
  colour: null,
  matchesPlayed: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  goalDifference: 0,
  points: 0,
  topScorer: null,
  stageStandings: [],
  yellowCards: 0,
  redCards: 0,
  blueCards: 0,
});

/**
 * - teams and standings rows of archived teams are dropped (the others keep
 *   their stored numbers);
 * - a league/group match with an archived team is dropped; a knockout match
 *   is kept so the tree keeps its shape, its archived side shown as the label;
 * - an archived winner is not named;
 * - player lines keep their numbers (owner's choice); an archived team next
 *   to a player reads as the label.
 */
export function hideArchivedTeams(data: Payload, archived: Set<number>): PublicTournamentPayload {
  const isArchived = (id: number | null | undefined) => id != null && archived.has(Number(id));
  const touches = (m: { team_a_id?: number | null; team_b_id?: number | null }) =>
    isArchived(m.team_a_id) || isArchived(m.team_b_id);
  const isKnockout = (stageIdx: number | null | undefined) =>
    stageIdx != null && stageIdx >= 0 && data.stages[stageIdx]?.kind === "knockout";

  const matches = data.matches.filter((m) => !touches(m) || isKnockout(m.stageIdx));

  const placeholderIds = new Set<number>();
  for (const m of matches) {
    if (isArchived(m.team_a_id)) placeholderIds.add(Number(m.team_a_id));
    if (isArchived(m.team_b_id)) placeholderIds.add(Number(m.team_b_id));
  }
  for (const p of data.players) if (isArchived(p.teamId)) placeholderIds.add(Number(p.teamId));

  return {
    ...data,
    tournament: {
      ...data.tournament,
      winner_team_id: isArchived(data.tournament.winner_team_id) ? null : data.tournament.winner_team_id,
    },
    teams: data.teams.filter((t) => !isArchived(t.id)),
    standings: data.standings.filter((s) => !isArchived(s.team_id)),
    matches,
    placeholderTeams: [...placeholderIds].map(placeholder),
  };
}
