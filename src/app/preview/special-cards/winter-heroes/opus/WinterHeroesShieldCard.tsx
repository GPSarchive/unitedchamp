// The big card of this edition: the shared card (../../opus-kit) in the finish
// of ./winterHeroesFinish.tsx.
"use client";

import type { BigCardProps } from "../../opus-kit/edition";
import EditionShieldCard from "../../opus-kit/EditionShieldCard";
import { WINTER_HEROES } from "./winterHeroesFinish";

export default function WinterHeroesShieldCard(props: BigCardProps) {
  return <EditionShieldCard edition={WINTER_HEROES} {...props} />;
}
