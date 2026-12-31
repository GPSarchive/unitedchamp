// The small card of this edition, for list rows: the shared mini card
// (../../opus-kit) in the finish of ./oneDayGloryFinish.tsx.
"use client";

import type { MiniCardProps } from "../../opus-kit/edition";
import EditionMiniCard from "../../opus-kit/EditionMiniCard";
import { ONE_DAY_GLORY } from "./oneDayGloryFinish";

export default function OneDayGloryMiniCard(props: MiniCardProps) {
  return <EditionMiniCard edition={ONE_DAY_GLORY} {...props} />;
}
