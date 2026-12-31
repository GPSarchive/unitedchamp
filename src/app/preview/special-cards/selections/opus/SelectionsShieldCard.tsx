// The big card of this edition: the shared card (../../opus-kit) in the finish
// of ./selectionsFinish.tsx.
"use client";

import type { BigCardProps } from "../../opus-kit/edition";
import EditionShieldCard from "../../opus-kit/EditionShieldCard";
import { SELECTIONS } from "./selectionsFinish";

export default function SelectionsShieldCard(props: BigCardProps) {
  return <EditionShieldCard edition={SELECTIONS} {...props} />;
}
