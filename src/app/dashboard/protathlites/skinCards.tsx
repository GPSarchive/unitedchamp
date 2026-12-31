// Which components draw each skin's card: the big shield card and the mini
// card of a list row. Keyed by the skin keys in ./skins.ts — TypeScript
// refuses to build until every skin listed there has its cards here.
//
// The cards still live in the preview folders where they are designed;
// «Θρύλος» is version 1 (the owner's choice over version 3, 2026-11-15);
// the next four are the v1 editions shown on /preview/special-cards/editions;
// the last four are the `opus` versions shown on /preview/special-cards/opus.
// Switching a version = changing that skin's two imports.
"use client";

import type { ComponentType } from "react";
import type { DirectoryTeam, StatTuple } from "@/app/preview/paiktes-v2/model";
import LegendMiniCard from "@/app/preview/special-cards/legend/v1/LegendMiniCard";
import LegendShieldCard from "@/app/preview/special-cards/legend/v1/LegendShieldCard";
import TotyMiniCard from "@/app/preview/special-cards/toty/v1/TotyMiniCard";
import TotyShieldCard from "@/app/preview/special-cards/toty/v1/TotyShieldCard";
import TotwMiniCard from "@/app/preview/special-cards/totw/v1/TotwMiniCard";
import TotwShieldCard from "@/app/preview/special-cards/totw/v1/TotwShieldCard";
import HeroMiniCard from "@/app/preview/special-cards/heroes/v1/HeroMiniCard";
import HeroShieldCard from "@/app/preview/special-cards/heroes/v1/HeroShieldCard";
import ProMiniCard from "@/app/preview/special-cards/pro-players/v1/ProMiniCard";
import ProShieldCard from "@/app/preview/special-cards/pro-players/v1/ProShieldCard";
import WinterChampionsMiniCard from "@/app/preview/special-cards/winter-champions/opus/WinterChampionsMiniCard";
import WinterChampionsShieldCard from "@/app/preview/special-cards/winter-champions/opus/WinterChampionsShieldCard";
import OneDayGloryMiniCard from "@/app/preview/special-cards/one-day-glory/opus/OneDayGloryMiniCard";
import OneDayGloryShieldCard from "@/app/preview/special-cards/one-day-glory/opus/OneDayGloryShieldCard";
import WinterHeroesMiniCard from "@/app/preview/special-cards/winter-heroes/opus/WinterHeroesMiniCard";
import WinterHeroesShieldCard from "@/app/preview/special-cards/winter-heroes/opus/WinterHeroesShieldCard";
import SelectionsMiniCard from "@/app/preview/special-cards/selections/opus/SelectionsMiniCard";
import SelectionsShieldCard from "@/app/preview/special-cards/selections/opus/SelectionsShieldCard";
import type { SkinKey } from "./skins";

export type BigCardProps = {
  first: string;
  last: string;
  photo: string | null;
  team: DirectoryTeam | null;
  stats: StatTuple | null;
  intro?: boolean;
};

export type MiniCardProps = {
  photo: string | null;
  logo: string | null;
  initial: string;
};

export const SKIN_CARDS: Record<SkinKey, { Big: ComponentType<BigCardProps>; Mini: ComponentType<MiniCardProps> }> = {
  legend: { Big: LegendShieldCard, Mini: LegendMiniCard },
  toty: { Big: TotyShieldCard, Mini: TotyMiniCard },
  totw: { Big: TotwShieldCard, Mini: TotwMiniCard },
  hero: { Big: HeroShieldCard, Mini: HeroMiniCard },
  pro: { Big: ProShieldCard, Mini: ProMiniCard },
  "winter-champions": { Big: WinterChampionsShieldCard, Mini: WinterChampionsMiniCard },
  "one-day-glory": { Big: OneDayGloryShieldCard, Mini: OneDayGloryMiniCard },
  "winter-heroes": { Big: WinterHeroesShieldCard, Mini: WinterHeroesMiniCard },
  selections: { Big: SelectionsShieldCard, Mini: SelectionsMiniCard },
};
