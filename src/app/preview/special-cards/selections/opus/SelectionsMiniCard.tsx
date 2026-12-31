// The small card of this edition, for list rows: the shared mini card
// (../../opus-kit) in the finish of ./selectionsFinish.tsx.
"use client";

import type { MiniCardProps } from "../../opus-kit/edition";
import EditionMiniCard from "../../opus-kit/EditionMiniCard";
import { SELECTIONS } from "./selectionsFinish";

export default function SelectionsMiniCard(props: MiniCardProps) {
  return <EditionMiniCard edition={SELECTIONS} {...props} />;
}
