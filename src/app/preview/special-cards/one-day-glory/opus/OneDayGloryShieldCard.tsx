// The big card of this edition: the shared card (../../opus-kit) in the finish
// of ./oneDayGloryFinish.tsx.
"use client";

import type { BigCardProps } from "../../opus-kit/edition";
import EditionShieldCard from "../../opus-kit/EditionShieldCard";
import { ONE_DAY_GLORY } from "./oneDayGloryFinish";

export default function OneDayGloryShieldCard(props: BigCardProps) {
  return <EditionShieldCard edition={ONE_DAY_GLORY} {...props} />;
}
