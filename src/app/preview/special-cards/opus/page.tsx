// Preview route — the four cards of 2026-12-31, version `opus`: «Winter
// Champions», «One Day Glory», «Winter Heroes», «Ultrachamp Selections».
// Each with a photo, with another photo, without a photo and with nothing at
// all; the mini cards; and one of each among normal minis, as in a list. Real
// players from the players directory; static + ISR like the directory itself.
//
// To try the photo framing on them: /preview/special-cards, one chip per card.
import type { Metadata } from "next";
import { isPlaceholderPhoto } from "@/app/lib/image-config";
import MiniCard from "@/app/paiktes/MiniCard";
import { loadDirectoryV3 } from "@/app/paiktes/data";
import type { DirectoryPlayer, DirectoryTeam } from "@/app/preview/paiktes-v2/model";
import OneDayGloryMiniCard from "../one-day-glory/opus/OneDayGloryMiniCard";
import OneDayGloryShieldCard from "../one-day-glory/opus/OneDayGloryShieldCard";
import SelectionsMiniCard from "../selections/opus/SelectionsMiniCard";
import SelectionsShieldCard from "../selections/opus/SelectionsShieldCard";
import WinterChampionsMiniCard from "../winter-champions/opus/WinterChampionsMiniCard";
import WinterChampionsShieldCard from "../winter-champions/opus/WinterChampionsShieldCard";
import WinterHeroesMiniCard from "../winter-heroes/opus/WinterHeroesMiniCard";
import WinterHeroesShieldCard from "../winter-heroes/opus/WinterHeroesShieldCard";
import PlainCard from "./PlainCard";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Νέες κάρτες · UltraChamp.gr",
  robots: { index: false, follow: false },
};

type Pick = { player: DirectoryPlayer; team: DirectoryTeam | null };

const GOALS = 2;

const CARDS = [
  { key: "winter-champions", label: "Winter Champions", Big: WinterChampionsShieldCard, Mini: WinterChampionsMiniCard },
  { key: "one-day-glory", label: "One Day Glory", Big: OneDayGloryShieldCard, Mini: OneDayGloryMiniCard },
  { key: "winter-heroes", label: "Winter Heroes", Big: WinterHeroesShieldCard, Mini: WinterHeroesMiniCard },
  { key: "selections", label: "Ultrachamp Selections", Big: SelectionsShieldCard, Mini: SelectionsMiniCard },
] as const;

/** A big card in a 300px box (the width it is designed for), at the page's scale: smaller on a phone. */
function Sized({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-[calc(420px*var(--card-scale))] w-[calc(300px*var(--card-scale))]">
      <div className="w-[300px] origin-top-left [transform:scale(var(--card-scale))]">{children}</div>
    </div>
  );
}

export default async function NewCardsPage() {
  const data = await loadDirectoryV3();
  const teamsById = new Map(data.teams.map((t) => [t.id, t] as const));

  // Players with numbers and a team that has a logo, top scorers first.
  const picks: Pick[] = data.players
    .filter((p) => p.season != null)
    .map((player) => ({ player, team: teamsById.get(player.teamIds[0]) ?? null }))
    .filter(({ team }) => team != null && !isPlaceholderPhoto(team.logo))
    .sort((a, b) => (b.player.season?.[GOALS] ?? 0) - (a.player.season?.[GOALS] ?? 0) || a.player.id - b.player.id);
  const withPhoto = picks.filter((pick) => !isPlaceholderPhoto(pick.player.photo));
  const withoutPhoto = picks.filter((pick) => isPlaceholderPhoto(pick.player.photo));

  const rows: { key: string; title: string; pick: Pick; plain?: boolean }[] = [
    { key: "a", title: "Εκδοχή Α: μοτίβο και στο κάτω μέρος", pick: withoutPhoto[0] },
    { key: "b", title: "Εκδοχή Β: κάτω μέρος όπως ήταν", pick: withoutPhoto[0], plain: true },
    { key: "photo", title: "Α, με φωτογραφία", pick: withPhoto[0] },
    { key: "photo2", title: "Με άλλη φωτογραφία", pick: withPhoto[2] },
    { key: "photo-b", title: "Β, με φωτογραφία", pick: withPhoto[2], plain: true },
    { key: "nophoto2", title: "Χωρίς φωτογραφία, άλλη ομάδα", pick: withoutPhoto[3] },
  ].filter((row) => row.pick != null);

  const miniPicks = [withPhoto[0], withPhoto[2], withoutPhoto[0]].filter((pick): pick is Pick => pick != null);
  const listPicks = [...withPhoto.slice(0, 7), ...withoutPhoto.slice(0, 5)].sort((a, b) => a.player.id - b.player.id);
  const initial = (p: DirectoryPlayer) => (p.last || p.first || "?").charAt(0).toUpperCase();
  const miniProps = ({ player, team }: Pick) => ({ photo: player.photo, logo: team?.logo ?? null, initial: initial(player) });

  return (
    <div className="min-h-screen bg-[#0a0a14] text-[#F3EFE6] [--card-scale:0.53] md:[--card-scale:0.86] xl:[--card-scale:1]">
      <div className="mx-auto max-w-[84rem] px-4 pb-20 pt-10 md:px-6 md:pt-14">
        <h1 className="text-4xl font-bold italic leading-none tracking-tight md:text-5xl">Νέες κάρτες</h1>

        {rows.map(({ key, title, pick, plain }, i) => (
          <section key={key} data-shot={key} className="mt-12 pt-2 md:mt-16">
            <h2 className="text-xl font-bold">{title}</h2>
            <div className="mt-10 flex flex-wrap justify-center gap-x-4 gap-y-10 md:justify-start md:gap-x-6">
              {CARDS.map(({ key: card, label, Big }) => (
                <figure key={card} data-shot={`${key}-${card}`}>
                  <Sized>
                    {plain ? (
                      <PlainCard
                        card={card}
                        first={pick.player.first}
                        last={pick.player.last}
                        photo={pick.player.photo}
                        team={pick.team}
                        stats={pick.player.season}
                        intro={i === 0}
                      />
                    ) : (
                      <Big
                        first={pick.player.first}
                        last={pick.player.last}
                        photo={pick.player.photo}
                        team={pick.team}
                        stats={pick.player.season}
                        intro={i === 0}
                      />
                    )}
                  </Sized>
                  <figcaption className="mt-3 text-center text-[13px] text-[#F3EFE6]/65">{label}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ))}

        <section data-shot="empty" className="mt-12 pt-2 md:mt-16">
          <h2 className="text-xl font-bold">Χωρίς φωτογραφία, σήμα και στατιστικά</h2>
          <div className="mt-10 flex flex-wrap justify-center gap-x-4 gap-y-10 md:justify-start md:gap-x-6">
            {CARDS.map(({ key, Big }) => (
              <Sized key={key}>
                <Big first="Όνομα" last="Επώνυμο" photo={null} team={null} stats={null} intro={false} />
              </Sized>
            ))}
          </div>
        </section>

        <section data-shot="minis" className="mt-12 md:mt-16">
          <h2 className="text-xl font-bold">Μικρή κάρτα</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 md:flex md:flex-wrap md:gap-x-12">
            {CARDS.map(({ key, label, Mini }) => (
              <figure key={key}>
                <div className="flex gap-2 md:gap-3">
                  {miniPicks.map((pick) => (
                    <div key={pick.player.id} className="w-12 md:w-14">
                      <Mini {...miniProps(pick)} />
                    </div>
                  ))}
                  <div className="hidden w-14 md:block">
                    <Mini photo={null} logo={null} initial="Ε" />
                  </div>
                </div>
                <figcaption className="mt-3 text-[13px] text-[#F3EFE6]/65">{label}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section data-shot="list" className="mt-12 md:mt-16">
          <h2 className="text-xl font-bold">Μέσα σε λίστα</h2>
          <div className="mt-8 flex flex-wrap gap-3">
            {listPicks.map((pick, i) => {
              const card = i % 3 === 1 ? CARDS[(i - 1) / 3] : undefined;
              return (
                <div key={pick.player.id} className="w-12 md:w-14">
                  {card ? <card.Mini {...miniProps(pick)} /> : <MiniCard {...miniProps(pick)} />}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
