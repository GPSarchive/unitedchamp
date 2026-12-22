// /matches/[id] for signed-in visitors: the proxy serves this page at that
// address when the request has a session cookie (lib/staffVariant.ts).
//
// Staff (admins and editors) get the admin surface under the public content —
// postpone / new date, the stats editor with «Save all», the match video (see
// MatchAdminSlot.tsx) — and can open matches of archived teams. Anyone else
// sees exactly the public page.
export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createSupabaseRSCClient } from "@/app/lib/supabase/supabaseServer";
import { canEditContent } from "@/app/lib/supabase/apiAuth";
import { parseMatchParam } from "../utils";
import { loadMatchView } from "../data";
import MatchPage from "../MatchPage";
import MatchAdminSlot from "../MatchAdminSlot";

export const metadata: Metadata = {
  title: "Αγώνας · UltraChamp.gr",
  robots: { index: false },
};

export default async function StaffMatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const id = parseMatchParam((await params).id);
  if (!id) notFound();

  const supabase = await createSupabaseRSCClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Editors and admins both get the full match-editing surface.
  const canEdit = canEditContent(user);

  const view = await loadMatchView(id, { includeArchived: canEdit });
  if (!view) notFound();

  const { saved } = await searchParams;
  return (
    <MatchPage
      view={view}
      adminSlot={canEdit ? <MatchAdminSlot matchId={view.id} saved={saved === "1"} /> : null}
    />
  );
}
