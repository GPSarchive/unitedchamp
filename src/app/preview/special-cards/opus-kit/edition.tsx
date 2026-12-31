// What one edition of this set brings to the shared cards
// (./EditionShieldCard.tsx, ./EditionMiniCard.tsx): its colours, its pictures
// and its title. Four editions use it: ../winter-champions/opus,
// ../one-day-glory/opus, ../winter-heroes/opus, ../selections/opus.
//
// The pictures are SVG strings, made the first time a card of the edition is
// drawn (a page without one pays nothing) and put in the page once, as CSS
// backgrounds, however many cards there are.

import type { CSSProperties } from "react";
import { MOUNT_MASK } from "../photoMount";
import { picture } from "./facets";

// The same props as every other skin's cards, so the dashboard and the public
// pages treat them alike.
export type { BigCardProps, MiniCardProps } from "@/app/dashboard/protathlites/skinCards";

/** Pictures as SVG shapes, each in the box named next to it. */
export type EditionArt = {
  /** Upper zone, no photo: 100 × 76. Lit from the left at rest, from the right when tilted. */
  zone: (fromRight: boolean) => string;
  /** Upper zone with a photo: only the shapes of ../photoMount are kept of it. 100 × 76. */
  mount: (fromRight: boolean) => string;
  /** Name band and the plate under the numbers: 292 × 185, from the top of the band down to the point. */
  lower: () => string;
  /** The foot under the numbers, where the title stands: 292 × 68. */
  foot: () => string;
  /** Mini card, upper zone without a photo: 100 × 84. */
  miniZone: () => string;
  /** Mini card, lower part: 100 × 62. Its title lines stand at 1/4 and 1/2 of the height. */
  miniLower: () => string;
};

export type Edition = {
  /** Lowercase latin; names the edition's CSS classes. */
  id: string;
  /** Two lines, in the foot of the big card and on the lower part of the mini. */
  title: readonly [string, string];
  /** Mini card only, where the title differs from the big card's. */
  miniTitle?: readonly [string, string];
  /** Size of the title's second line on the big card, when it is not that of the first. */
  secondLine?: string;
  colors: {
    /** Behind everything on the face. */
    face: string;
    rim: string;
    rimMini: string;
    /** The hair of colour between rim and face. */
    innerLine: string;
    /** Halo behind the card. */
    glow: string;
    /** The light that follows the mouse, as "r,g,b". */
    light: string;
    last: string;
    first: string;
    numbers: string;
    labels: string;
    /** The two lines of the title. */
    title: readonly [string, string];
    miniTitle: readonly [string, string];
    /** Medallion around the team logo when there is a photo. */
    medallion: { fill: string; ring: string; line: string };
    /** Outline shown when there is neither photo nor logo. */
    silhouette: string;
  };
  art: EditionArt;
  /** A picture laid over the card and allowed a little past its edge (the beanie). */
  crown?: {
    /** SVG shapes in a `size` × `size` box. */
    size: number;
    big: () => string;
    mini: () => string;
    /** Where it sits, in percent of the card. */
    place: CSSProperties;
    placeMini: CSSProperties;
  };
};

export const classes = (edition: Edition) => {
  const base = `uc-${edition.id}`;
  return {
    zone: `${base}-zone`,
    zoneTilted: `${base}-zone-tilted`,
    mount: `${base}-mount`,
    mountTilted: `${base}-mount-tilted`,
    lower: `${base}-lower`,
    foot: `${base}-foot`,
    crown: `${base}-crown`,
    miniCrown: `${base}-mini-crown`,
    miniZone: `${base}-mini-zone`,
    miniMount: `${base}-mini-mount`,
    miniLower: `${base}-mini-lower`,
  };
};

const STRETCH = "background-size:100% 100%;background-repeat:no-repeat";
const MASK =
  `-webkit-mask-image:${MOUNT_MASK};mask-image:${MOUNT_MASK};-webkit-mask-size:100% 100%;mask-size:100% 100%;` +
  `-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat`;

const made = new Map<string, string>();

function css(edition: Edition, mini: boolean): string {
  const key = `${edition.id}:${mini}`;
  const ready = made.get(key);
  if (ready) return ready;
  const { art, crown } = edition;
  const c = classes(edition);
  const rule = (name: string, image: string, more = "") => `.${name}{${STRETCH};background-image:${image};${more}}`;
  const text = mini
    ? rule(c.miniZone, picture(100, 84, art.miniZone())) +
      rule(c.miniMount, picture(100, 76, art.mount(false)), MASK) +
      rule(c.miniLower, picture(100, 62, art.miniLower())) +
      (crown ? rule(c.miniCrown, picture(crown.size, crown.size, crown.mini())) : "")
    : rule(c.zone, picture(100, 76, art.zone(false))) +
      rule(c.zoneTilted, picture(100, 76, art.zone(true))) +
      rule(c.mount, picture(100, 76, art.mount(false)), MASK) +
      rule(c.mountTilted, picture(100, 76, art.mount(true)), MASK) +
      rule(c.lower, picture(292, 185, art.lower())) +
      rule(c.foot, picture(292, 68, art.foot())) +
      (crown ? rule(c.crown, picture(crown.size, crown.size, crown.big())) : "");
  made.set(key, text);
  return text;
}

/** Puts the edition's pictures in the page. React keeps one copy per `href` in <head>. */
export function EditionStyles({ edition, mini = false }: { edition: Edition; mini?: boolean }) {
  return (
    <style href={`uc-${edition.id}-${mini ? "mini" : "big"}`} precedence="medium">
      {css(edition, mini)}
    </style>
  );
}
