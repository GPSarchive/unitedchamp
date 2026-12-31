// The small card of this edition, for list rows: the shared mini card
// (../../opus-kit) in the finish of ./winterHeroesFinish.tsx.
"use client";

import type { MiniCardProps } from "../../opus-kit/edition";
import EditionMiniCard from "../../opus-kit/EditionMiniCard";
import { WINTER_HEROES } from "./winterHeroesFinish";

export default function WinterHeroesMiniCard(props: MiniCardProps) {
  return <EditionMiniCard edition={WINTER_HEROES} {...props} />;
}
