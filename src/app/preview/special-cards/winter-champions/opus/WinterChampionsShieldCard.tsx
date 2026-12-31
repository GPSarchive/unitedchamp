// The big card of this edition: the shared card (../../opus-kit) in the finish
// of ./winterChampionsFinish.tsx.
"use client";

import type { BigCardProps } from "../../opus-kit/edition";
import EditionShieldCard from "../../opus-kit/EditionShieldCard";
import { WINTER_CHAMPIONS } from "./winterChampionsFinish";

export default function WinterChampionsShieldCard(props: BigCardProps) {
  return <EditionShieldCard edition={WINTER_CHAMPIONS} {...props} />;
}
