// The small card of this edition, for list rows: the shared mini card
// (../../opus-kit) in the finish of ./winterChampionsFinish.tsx.
"use client";

import type { MiniCardProps } from "../../opus-kit/edition";
import EditionMiniCard from "../../opus-kit/EditionMiniCard";
import { WINTER_CHAMPIONS } from "./winterChampionsFinish";

export default function WinterChampionsMiniCard(props: MiniCardProps) {
  return <EditionMiniCard edition={WINTER_CHAMPIONS} {...props} />;
}
