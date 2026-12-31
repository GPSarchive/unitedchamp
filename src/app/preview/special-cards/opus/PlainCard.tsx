// The four cards with their lower part plain, only for the comparison on this page.
"use client";

import EditionShieldCard from "../opus-kit/EditionShieldCard";
import type { BigCardProps } from "../opus-kit/edition";
import { ONE_DAY_GLORY_PLAIN } from "../one-day-glory/opus/oneDayGloryFinish";
import { SELECTIONS_PLAIN } from "../selections/opus/selectionsFinish";
import { WINTER_CHAMPIONS_PLAIN } from "../winter-champions/opus/winterChampionsFinish";
import { WINTER_HEROES_PLAIN } from "../winter-heroes/opus/winterHeroesFinish";

const PLAIN = {
  "winter-champions": WINTER_CHAMPIONS_PLAIN,
  "one-day-glory": ONE_DAY_GLORY_PLAIN,
  "winter-heroes": WINTER_HEROES_PLAIN,
  selections: SELECTIONS_PLAIN,
};

export default function PlainCard({ card, ...props }: BigCardProps & { card: keyof typeof PLAIN }) {
  return <EditionShieldCard edition={PLAIN[card]} {...props} />;
}
