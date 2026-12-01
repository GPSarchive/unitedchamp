"use server";

// Server action for /dashboard/xaraktiristika: give or take one hand-given
// badge for one player, in the ACTIVE season (decided here, never by the
// browser). The automatic tier badges are computed, so they cannot be set.
//
// Server Actions are public POST endpoints — the action re-checks that the
// caller is an admin before touching player_badges. Writes go through the
// service role (the table's RLS admits admins only).

import { revalidatePath, updateTag } from "next/cache";
import { createSupabaseRouteClient } from "@/app/lib/supabase/supabaseServer";
import { isAdmin } from "@/app/lib/supabase/apiAuth";
import { supabaseAdmin } from "@/app/lib/supabase/supabaseAdmin";
import { getActiveSeason } from "@/app/lib/seasons";
import { isManualBadgeKey } from "@/app/lib/badges/catalog";
import { BADGES_TABLE, isMissingTable, PLAYER_BADGES_TAG } from "@/app/lib/badges/load";

const PAGE = "/dashboard/xaraktiristika";

type Result = { success: true } | { success: false; error: string };

function readableError(err: { code?: string; message?: string } | null | undefined): string {
  if (!err) return "Άγνωστο σφάλμα.";
  if (isMissingTable(err)) {
    return "Ο πίνακας player_badges δεν υπάρχει ακόμη. Τρέξτε το migrations/add-player-badges.sql στη Supabase.";
  }
  if (err.code === "23503") return "Ο παίκτης ή η σεζόν δεν υπάρχει πια. Ανανεώστε τη σελίδα.";
  return err.message ?? "Άγνωστο σφάλμα.";
}

export async function setPlayerBadge(input: { playerId: number; badge: string; on: boolean }): Promise<Result> {
  try {
    const supabase = await createSupabaseRouteClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user || !isAdmin(user)) return { success: false, error: "Δεν έχετε δικαίωμα διαχειριστή." };

    const { playerId, badge, on } = input ?? {};
    if (typeof playerId !== "number" || !Number.isInteger(playerId) || playerId <= 0) {
      return { success: false, error: "Άκυρος παίκτης." };
    }
    if (!isManualBadgeKey(badge)) return { success: false, error: "Άγνωστο χαρακτηριστικό." };
    if (typeof on !== "boolean") return { success: false, error: "Άκυρη ενέργεια." };

    const season = await getActiveSeason();
    if (!season) return { success: false, error: "Δεν υπάρχει ενεργή σεζόν." };

    const { error } = on
      ? await supabaseAdmin
          .from(BADGES_TABLE)
          .upsert(
            { player_id: playerId, season_label: season.label, badge, created_by_email: user.email ?? null },
            { onConflict: "player_id,season_label,badge", ignoreDuplicates: true },
          )
      : await supabaseAdmin
          .from(BADGES_TABLE)
          .delete()
          .eq("player_id", playerId)
          .eq("season_label", season.label)
          .eq("badge", badge);
    if (error) return { success: false, error: readableError(error) };

    // This page, the players page (ISR) and every cached profile with badges.
    revalidatePath(PAGE);
    revalidatePath("/paiktes");
    updateTag(PLAYER_BADGES_TAG);
    return { success: true };
  } catch (err) {
    console.error("[xaraktiristika/setPlayerBadge]", err);
    return { success: false, error: err instanceof Error ? err.message : "Άγνωστο σφάλμα." };
  }
}
