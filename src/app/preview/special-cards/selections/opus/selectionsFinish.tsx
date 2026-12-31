// «Ultrachamp Selections»: yellow, black and white, the colours of the
// UltraChamp logo — the league's own team.
//
//   · upper zone: the facets of the other special cards, in yellow (with a
//     photo: the same yellow at the corners);
//   · the name on black, the numbers in black on yellow;
//   · the foot is black, with two small chevrons under the title.
//
// Black AND gold is the normal card, so here yellow covers most of the face
// and is a plain, strong yellow, not a metal.

import { facetedLower, HOUSE, HOUSE_MINI } from "../../opus-kit/houseMesh";
import type { Edition } from "../../opus-kit/edition";
import { MOUNT_MESH, n, paintFacets, type Paint, type Ramp } from "../../opus-kit/facets";

const YELLOW: Ramp = ["#B07A00", "#D29800", "#EDB406", "#FBC91A", "#FFD938", "#FFE669", "#FFF2A6"];
const BLACK = "#121212";
const SUN = "#FFD52E";

const PAINT: Paint = {
  ramp: () => YELLOW,
  ambient: (x, y) => 0.6 - 0.12 * x - 0.05 * y,
  relief: 0.46,
  fold: 0.08,
  edge: "#FFFBE0",
  glint: 0.7,
};

/** One flat chevron with its point at (w/2, y), `t` thick. */
const vee = (w: number, y: number, t: number, slope: number) => {
  const rise = (w / 2) * slope;
  return `M0 ${n(y - rise)}L${w / 2} ${n(y)}L${w} ${n(y - rise)}V${n(y - rise + t)}L${w / 2} ${n(y + t)}L0 ${n(y - rise + t)}Z`;
};

/** The card with its lower part plain, as first drawn: kept to compare. */
export const SELECTIONS_PLAIN: Edition = {
  id: "selections-plain",
  title: ["Ultrachamp", "Selections"],
  miniTitle: ["ULTRACHAMP", "SELECTIONS"],
  colors: {
    face: SUN,
    rim: "conic-gradient(from 124deg at 50% 50%, #F2BC0A 0%, #FFD52E 18%, #FFF6BF 30%, #FFD938 44%, #E9AE00 60%, #FFE669 78%, #FFD52E 90%, #F2BC0A 100%)",
    rimMini: "linear-gradient(150deg, #FFD52E 0%, #FFF2A6 38%, #F2BC0A 66%, #FFE669 100%)",
    innerLine: BLACK,
    glow: "#F2BC0A",
    light: "255,255,240",
    last: "#FFFFFF",
    first: SUN,
    numbers: BLACK,
    labels: "#4A3600",
    title: ["#FFFFFF", SUN],
    miniTitle: [SUN, BLACK],
    medallion: { fill: "#FFFFFF", ring: BLACK, line: SUN },
    silhouette: "#5C4400",
  },
  art: {
    zone: (fromRight) => paintFacets(HOUSE, PAINT, { fromRight }),
    mount: (fromRight) => paintFacets(MOUNT_MESH, PAINT, { fromRight, mirror: true }),
    lower: () => {
      const pleats = [62, 98, 134, 170, 206].map((y) => vee(292, y, 18, 0.59)).join("");
      return (
        `<defs><linearGradient id='p' x2='0' y2='1'><stop stop-color='#FFDB3E'/><stop offset='1' stop-color='#F9C515'/></linearGradient>` +
        `<linearGradient id='b'><stop stop-color='#0B0B0B'/><stop offset='.5' stop-color='#262626'/><stop offset='1' stop-color='#0B0B0B'/></linearGradient></defs>` +
        `<path fill='url(#p)' d='M0 0h292v185H0z'/><path fill='#E9AE00' fill-opacity='.3' d='${pleats}'/>` +
        `<path fill='url(#b)' d='M0 0h292v56H0z'/><path fill='#fff' d='M0 3.4h292v1.3H0zM0 51.3h292v1.3H0z'/>`
      );
    },
    foot: () =>
      `<path fill='${BLACK}' d='M0 0h292v68H0z'/>` +
      `<g transform='translate(136 0)'><path fill='${SUN}' d='${vee(20, 51.5, 2.6, 0.59)}'/><path fill='#fff' d='${vee(20, 56.3, 1.6, 0.59)}'/></g>`,
    miniZone: () => paintFacets(HOUSE_MINI, PAINT, { edgeWidth: 1 }),
    miniLower: () =>
      `<path fill='${SUN}' d='M0 0h100v62H0z'/><path fill='${BLACK}' d='M0 0h100v23.4H0z'/>` +
      `<g transform='translate(41 0)'><path fill='${BLACK}' d='${vee(18, 50, 3, 0.59)}'/></g>`,
  },
};

/** The card in use: the facets go on under the name and the numbers. */
export const SELECTIONS: Edition = {
  ...SELECTIONS_PLAIN,
  id: "selections",
  art: {
    ...SELECTIONS_PLAIN.art,
    ...facetedLower({
      band: ["#080808", "#171717", "#2A2A2A"],
      plate: ["#EFBB0C", "#FBCB20", "#FFDF52"],
      foot: ["#080808", "#151515", "#262626"],
      edge: "#FFF6C8",
      lines: `<path fill='#fff' d='M0 3.4h292v1.3H0zM0 51.3h292v1.3H0z'/>`,
      footLine: BLACK,
      emblem: `<g transform='translate(136 0)'><path fill='${SUN}' d='${vee(20, 51.5, 2.6, 0.59)}'/><path fill='#fff' d='${vee(20, 56.3, 1.6, 0.59)}'/></g>`,
    }),
  },
};
