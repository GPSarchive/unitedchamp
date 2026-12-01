// app/tournaments/page.tsx - Using Reusable Utility
// ISR: must stay well under the 5-min signed-logo TTL (signTournamentLogos.ts)
export const revalidate = 60;

import { supabaseAdmin } from "@/app/lib/supabase/supabaseAdmin";
import { getActiveSeasonCached, NO_SEASON } from "@/app/lib/seasonScope";
import TournamentsClients from "./TournamentsClient";
import type { Tournament } from "@/app/tournaments/useTournamentData";
import { signTournamentLogos } from "./signTournamentLogos"; // ✅ Import utility

export default async function TournamentsPage() {
  try {
    // 1) The ACTIVE season's tournaments only. Older seasons: /seasons.
    const activeSeason = await getActiveSeasonCached();
    const { data: tournamentsData, error: tournamentsError } = await supabaseAdmin
      .from('tournaments')
      .select('id, name, slug, format, season, logo, status, winner_team_id, winner_team:teams!winner_team_id(name, deleted_at)')
      .eq('season', activeSeason?.label ?? NO_SEASON)
      .order('id', { ascending: true });

    if (tournamentsError || !tournamentsData) {
      throw new Error(`Failed to fetch tournaments: ${tournamentsError?.message || 'No data'}`);
    }

    // 2) Map winner team name from join
    //    An archived winner is never printed (lib/archivedTeams.ts).
    const mapped = tournamentsData.map((t: any) => ({
      ...t,
      winner_team_id: t.winner_team?.deleted_at ? null : t.winner_team_id,
      winner_team_name: t.winner_team?.deleted_at ? null : (t.winner_team?.name ?? null),
      winner_team: undefined,
    })) as Tournament[];

    // 3) Sign tournament logos
    const tournaments = await signTournamentLogos(mapped);

    // 4) Pass to client component with signed URLs
    return <TournamentsClients initialTournaments={tournaments} />;
  } catch (error) {
    console.error("Error loading tournaments:", error);
    return <div>Error loading tournaments: {(error as Error).message}</div>;
  }
}
