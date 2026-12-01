// Preview route — the player badges («Χαρακτηριστικά») as METAL plates:
// bronze / silver / gold for the three automatic tiers, black onyx for the
// hand-given ones. Chosen by the owner 2026-12-01: this page now renders the
// real component (src/app/lib/badges/PlayerBadges.tsx) as a reference sheet.
//
import type { Metadata } from "next";
import { EXTRA_BADGES, SPECIAL_BADGES, TIER_GROUPS, badgeDef, type BadgeDef } from "@/app/lib/badges/catalog";
import MiniCard from "@/app/paiktes/MiniCard";
import { NAME_LETTERING } from "@/app/paiktes/nameStyles";
import type { StatTuple } from "@/app/preview/paiktes-v2/model";
import { SkinnedBigCard } from "@/app/preview/special-cards/SkinnedCards";
import MetalBadges, { PlayerBadge as MetalBadge } from "@/app/lib/badges/PlayerBadges";

export const metadata: Metadata = {
  title: "Χαρακτηριστικά: μεταλλικές πλάκες · UltraChamp.gr",
  robots: { index: false, follow: false },
};

// A made-up player: 84 goals (Goal Machine), 11 MVP (Super Star), 24
// appearances (Regular), and three hand-given badges.
const SAMPLE = {
  first: "Νίκος",
  last: "Δειγματίδης",
  team: { id: 0, name: "Ομάδα Δείγμα", logo: null },
  facts: "Επιθετικός · 27 ετών",
  stats: [24, 17, 84, 12, 11, 0, 2, 0, 0] as unknown as StatTuple,
  badges: ["goal-machine", "super-star", "regular", "hellas-international", "the-leader", "ibrah"],
};

const defs = (keys: readonly { key: string }[]): BadgeDef[] =>
  keys.map((b) => badgeDef(b.key)).filter((d) => d !== null);

const HEADING = "text-[13px] font-semibold uppercase tracking-[0.14em] text-[#F3EFE6]/55";
const SUBHEADING = "text-[12px] uppercase tracking-[0.1em] text-[#F3EFE6]/45";

export default function BadgesMetalPage() {
  return (
    <main className="min-h-screen bg-[#09090b] text-[#F3EFE6]">
      <div className="mx-auto max-w-5xl px-4 pb-24 pt-10 md:px-6 md:pt-14">
        <h1 className="text-2xl font-semibold md:text-3xl">Χαρακτηριστικά: μεταλλικές πλάκες</h1>

        {/* 1. The fifteen automatic badges: one row per group, bronze → silver → gold. */}
        <section className="mt-10">
          <h2 className={HEADING}>Αυτόματα</h2>
          <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-1 sm:gap-y-3">
            {TIER_GROUPS.map((group) => (
              <div
                key={group.key}
                className="grid min-w-0 gap-2 sm:grid-cols-[9rem_repeat(3,11.5rem)] sm:items-center sm:gap-3"
              >
                <div className={SUBHEADING}>{group.label}</div>
                {defs(group.tiers).map((def) => (
                  <div key={def.key} className="min-w-0">
                    <MetalBadge def={def} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* 2. The fourteen hand-given badges. */}
        <section className="mt-12">
          <h2 className={HEADING}>Με απονομή</h2>
          <div className={`mt-4 ${SUBHEADING}`}>Ειδικά</div>
          <MetalBadges badges={SPECIAL_BADGES.map((b) => b.key)} className="mt-2" />
          <div className={`mt-5 ${SUBHEADING}`}>Επιπλέον</div>
          <MetalBadges badges={EXTRA_BADGES.map((b) => b.key)} className="mt-2" />
        </section>

        {/* 3. As on the open profile: under the name, next to the big card. */}
        <section className="mt-12">
          <h2 className={HEADING}>Στο προφίλ</h2>
          <div className="mt-5 grid gap-8 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:gap-10">
            <div className="relative mx-auto w-full max-w-[20rem] md:mx-0">
              <SkinnedBigCard
                playerId={null}
                first={SAMPLE.first}
                last={SAMPLE.last}
                photo={null}
                team={SAMPLE.team}
                stats={SAMPLE.stats}
                intro={false}
              />
            </div>
            <div className="min-w-0">
              <div className="uppercase">
                <span className="block text-lg leading-none tracking-[0.08em] text-[#F3EFE6]/75">{SAMPLE.first}</span>
                <span
                  className={`mt-2 block pr-2 leading-[1.05] ${NAME_LETTERING.title}`}
                  style={NAME_LETTERING.style}
                >
                  {SAMPLE.last}
                </span>
              </div>
              <p className="mt-3 text-lg text-[#F3EFE6]/80">{SAMPLE.facts}</p>
              <MetalBadges badges={SAMPLE.badges} className="mt-4" />
            </div>
          </div>
        </section>

        {/* 4. The same badges at mini size, as on a list line. */}
        <section className="mt-12">
          <h2 className={HEADING}>Μικρό μέγεθος</h2>
          <div className="mt-4 max-w-xl divide-y divide-[#F3EFE6]/[0.08]">
            {[false, true].map((withLabel) => (
              <div key={String(withLabel)} className="flex min-w-0 items-center gap-3 py-3 md:gap-4">
                <div className="w-[3.25rem] shrink-0 md:w-14">
                  <MiniCard photo={null} logo={null} initial={SAMPLE.last.charAt(0)} />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[0.8rem] uppercase leading-none tracking-[0.08em] text-[#F3EFE6]/70">
                    {SAMPLE.first}
                  </div>
                  <div
                    className={`mt-1 truncate pr-2 uppercase leading-[1.08] ${NAME_LETTERING.row}`}
                    style={NAME_LETTERING.style}
                  >
                    {SAMPLE.last}
                  </div>
                  <MetalBadges badges={SAMPLE.badges} size="sm" label={withLabel} className="mt-1.5" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
