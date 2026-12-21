// Match page, built around the player cards of the players page, in two
// versions: before the match is played (squads) and after (score, match
// sheet). See MatchPage.tsx.
//
// ISR, the same page for every visitor: do not read cookies, headers or
// searchParams here. Anyone signed in is served ./staff/page.tsx at this same
// address (lib/staffVariant.ts), which adds the staff's tools. Edits drop the
// cached page through lib/revalidatePublicPages.ts.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseMatchParam } from "./utils";
import { loadMatchView } from "./data";
import MatchPage from "./MatchPage";

export const revalidate = 60;

// Without it a dynamic segment is rendered on every request, `revalidate` or not.
export function generateStaticParams() {
  return [];
}

export const metadata: Metadata = {
  title: "Αγώνας · UltraChamp.gr",
};

export default async function MatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseMatchParam((await params).id);
  if (!id) notFound();

  const view = await loadMatchView(id);
  if (!view) notFound();

  return <MatchPage view={view} />;
}
