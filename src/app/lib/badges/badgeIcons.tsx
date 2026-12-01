// One icon per badge, as the owner picked them on the badge icon board
// (2026-11-25). The three tiers of an automatic group share their group's
// icon: the tier is shown by the badge's look, not by a different icon (as in
// NBA 2K, EA FC PlayStyles and GitHub achievements).
//
// Icons come from installed libraries only (react-icons: Game Icons, Tabler,
// Phosphor, Material). Game Icons are CC BY 3.0 (game-icons.net) and need a
// credit line on the site. IbrahIcon is Game Icons' GiAcrobatic with its arrow
// removed and a ball added (see IbrahIcon.tsx).

import type { ComponentType, SVGProps } from "react";
import {
  GiCardJoker,
  GiDefensiveWall,
  GiDodging,
  GiEyeTarget,
  GiGloves,
  GiMinotaur,
  GiMissileSwarm,
  GiSoccerBall,
  GiSpartanHelmet,
  GiSpiralArrow,
  GiSportMedal,
  GiSprint,
  GiStarMedal,
  GiTrophyCup,
} from "react-icons/gi";
import { MdStadium } from "react-icons/md";
import { PiSneakerMove } from "react-icons/pi";
import { TbHexagonLetterC, TbWorld } from "react-icons/tb";
import type { TierGroupKey } from "./catalog";
import IbrahIcon from "./IbrahIcon";

export type BadgeIcon = ComponentType<{ size?: string | number } & SVGProps<SVGSVGElement>>;

/**
 * Automatic groups: one icon for all three tiers. MVP and goalkeeper use the
 * same icons as the site's match awards (owner, 2026-11-25): the star medal,
 * and the gloves — coloured like every other badge here; the gold gloves are
 * only the best-goalkeeper award on match pages (StatIcons BestGkIcon).
 */
export const TIER_GROUP_ICONS: Record<TierGroupKey, BadgeIcon> = {
  goals: GiSoccerBall,
  assists: PiSneakerMove,
  mvp: GiStarMedal,
  goalkeeper: GiGloves,
  appearances: MdStadium,
};

/** Hand-given badges, by catalog key. */
export const MANUAL_BADGE_ICONS: Record<string, BadgeIcon> = {
  "hellas-international": GiSpartanHelmet,
  "club-international": TbWorld,
  "champion-legacy": GiTrophyCup,
  "master-legacy": GiSportMedal,
  "the-leader": TbHexagonLetterC,
  "the-engine": GiSprint,
  "game-changer": GiCardJoker,
  messing: GiDodging,
  "machine-gun": GiMissileSwarm,
  ibrah: IbrahIcon,
  "man-of-steel": GiDefensiveWall,
  artista: GiSpiralArrow,
  bull: GiMinotaur,
  "the-vision": GiEyeTarget,
};
