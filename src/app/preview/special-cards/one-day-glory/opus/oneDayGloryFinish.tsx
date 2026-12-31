// «One Day Glory»: orange and purple, for the best players of the Ultra Cup —
// a cup won in one day, so the colours are a sunset's.
//
//   · upper zone: the facets of the other special cards, gold and orange at
//     the name, the purple of the evening at the top (with a photo: purple
//     corners above, orange corners below);
//   · the name and the numbers on deep purple, the foot orange.

import { facetedLower, HOUSE, HOUSE_MINI } from "../../opus-kit/houseMesh";
import type { Edition } from "../../opus-kit/edition";
import { blend, clamp01, MOUNT_MESH, n, paintFacets, type Paint, type Ramp } from "../../opus-kit/facets";

const GOLD: Ramp = ["#C2510A", "#E36A0C", "#F98414", "#FF9C2B", "#FFB648", "#FFD06F", "#FFE7A6"];
const ORANGE: Ramp = ["#7A2208", "#A5340A", "#CE480C", "#EE6112", "#FF7C22", "#FF9A45", "#FFBC78"];
const PLUM: Ramp = ["#3A0B3E", "#561258", "#761B70", "#952685", "#B23A94", "#CC5AA4", "#E283B8"];
const NIGHT: Ramp = ["#16062F", "#230A48", "#331063", "#451880", "#58229C", "#6E33B8", "#8A4DD2"];

const DEEP = "#220944";
const APRICOT = "#FFB877";

/** From the horizon up: 0 at the sun, 1 at the far corners. */
function sky(height: number): Ramp {
  if (height < 0.3) return blend(GOLD, ORANGE, height / 0.3);
  if (height < 0.56) return blend(ORANGE, PLUM, (height - 0.3) / 0.26);
  return blend(PLUM, NIGHT, (height - 0.56) / 0.24);
}

const PAINT: Paint = {
  ramp: (x, y) => sky(clamp01(Math.hypot((x - 0.5) * 0.95, 1.06 - y) / 1.12)),
  ambient: () => 0.52,
  relief: 0.36,
  fold: 0.08,
  edge: "#FFE9C4",
  glint: 0.42,
};

/** With a photo only the corners are kept: purple above, orange below. */
const MOUNT_PAINT: Paint = { ...PAINT, ramp: (_x, y) => (y < 0.5 ? NIGHT : ORANGE), ambient: () => 0.6 };

/** The sun going down behind stripes: thin and far apart at first, then closing up into solid colour. */
function stripes(w: number, bars: readonly (readonly [number, number])[], solidFrom: number, h: number, fill: string): string {
  return `<path fill='${fill}' d='${bars.map(([y, t]) => `M0 ${n(y)}h${w}v${n(t)}H0z`).join("")}M0 ${solidFrom}h${w}V${h}H0z'/>`;
}

/** A small rising sun, under the title. */
const SUN_MARK =
  `<g fill='${DEEP}' stroke='${DEEP}' stroke-width='1.3' stroke-linecap='round'><path stroke='none' d='M141.6 55.5a4.4 4.4 0 0 1 8.8 0z'/>` +
  `<path d='M138.2 55.5h-1.6M153.8 55.5h1.6M140.5 50l-1.2-1.2M151.5 50l1.2-1.2M146 47.7v-1.7'/></g>`;

/** The card with its lower part plain, as first drawn: kept to compare. */
export const ONE_DAY_GLORY_PLAIN: Edition = {
  id: "one-day-glory-plain",
  title: ["One Day Glory", "Ultra Cup"],
  miniTitle: ["ONE DAY", "GLORY"],
  secondLine: "0.68rem",
  colors: {
    face: DEEP,
    rim: "linear-gradient(172deg, #6E33B8 0%, #A65BE0 14%, #8A3FC4 34%, #D9487E 52%, #FF7C22 66%, #FFC55E 80%, #FF8A2A 100%)",
    rimMini: "linear-gradient(172deg, #7C3CC8 0%, #A65BE0 18%, #D9487E 50%, #FF8A2A 72%, #FFC55E 100%)",
    innerLine: "#1A0636",
    glow: "#E8631C",
    light: "255,226,178",
    last: "#FFF6EA",
    first: APRICOT,
    numbers: "#FFF6EA",
    labels: APRICOT,
    title: ["#2A0A4F", "#2A0A4F"],
    miniTitle: ["#FFF6EA", "#2A0A4F"],
    medallion: { fill: "#FFF4E2", ring: "#FF8A2A", line: "rgba(26,6,54,0.85)" },
    silhouette: "#FFE3B8",
  },
  art: {
    zone: (fromRight) => paintFacets(HOUSE, PAINT, { fromRight }),
    mount: (fromRight) => paintFacets(MOUNT_MESH, MOUNT_PAINT, { fromRight, mirror: true }),
    lower: () =>
      `<defs><linearGradient id='b'><stop stop-color='#3A1170'/><stop offset='.5' stop-color='#531C97'/><stop offset='1' stop-color='#3A1170'/></linearGradient>` +
      `<linearGradient id='p' x2='0' y2='1'><stop stop-color='#33105F'/><stop offset='1' stop-color='${DEEP}'/></linearGradient>` +
      `<linearGradient id='h'><stop stop-color='#E8581A'/><stop offset='.3' stop-color='#FF8A2A'/><stop offset='.5' stop-color='#FFE9AE'/>` +
      `<stop offset='.7' stop-color='#FF8A2A'/><stop offset='1' stop-color='#E8581A'/></linearGradient>` +
      `<radialGradient id='g' gradientUnits='userSpaceOnUse' cx='146' cy='0' r='150' gradientTransform='matrix(1 0 0 .3 0 0)'>` +
      `<stop stop-color='#FF8A2A' stop-opacity='.42'/><stop offset='1' stop-color='#FF8A2A' stop-opacity='0'/></radialGradient></defs>` +
      `<path fill='url(#p)' d='M0 56h292v129H0z'/><path fill='url(#b)' d='M0 0h292v56H0z'/><path fill='url(#g)' d='M0 0h292v56H0z'/>` +
      `<path fill='url(#h)' d='M0 0h292v2.6H0z'/><path fill='url(#h)' opacity='.55' d='M0 55h292v1.4H0z'/>`,
    foot: () =>
      `<defs><linearGradient id='s' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='68'>` +
      `<stop stop-color='#FFB648'/><stop offset='.45' stop-color='#FF8426'/><stop offset='1' stop-color='#E2461F'/></linearGradient></defs>` +
      stripes(292, [[0.4, 1], [3, 1.7], [6, 2.4]], 9.4, 68, "url(#s)") + SUN_MARK,
    miniZone: () => paintFacets(HOUSE_MINI, PAINT, { edgeWidth: 1 }),
    miniLower: () =>
      `<defs><linearGradient id='s' x2='0' y2='1'><stop stop-color='#FFB03E'/><stop offset='1' stop-color='#E9521F'/></linearGradient></defs>` +
      `<path fill='#43157F' d='M0 0h100v62H0z'/><path fill='#FF9A36' d='M0 0h100v2H0z'/>` +
      `<path fill='url(#s)' d='M0 23.6h100V62H0z'/>`,
  },
};

/** The card in use: the facets go on under the name and the numbers. */
export const ONE_DAY_GLORY: Edition = {
  ...ONE_DAY_GLORY_PLAIN,
  id: "one-day-glory",
  art: {
    ...ONE_DAY_GLORY_PLAIN.art,
    ...facetedLower({
      band: ["#35106A", "#4A1888", "#5C24A4"],
      plate: ["#1E083D", "#2C0D54", "#3B156C"],
      foot: ["#EE6A1C", "#FF8E2C", "#FFB04A"],
      edge: "#FFE3C0",
      lines: `<path fill='#FF9A36' d='M0 0h292v2H0z'/><path fill='#FF9A36' fill-opacity='.5' d='M0 55h292v1.2H0z'/>`,
      footLine: "#FFD27A",
      emblem: SUN_MARK,
    }),
  },
};
