// «Winter Champions»: green and red, with a beanie on the card's corner.
//
//   · upper zone: pine-green facets that turn berry red toward the name, with
//     a little snow (with a photo: green corners above, red corners below);
//   · the name on a red knitted band, like a scarf; the numbers on pine green;
//   · the foot: a row of winter-jumper pattern over the title;
//   · a knitted beanie pulled over the upper right corner of the card. It
//     hangs on the card, never on the photo: a face is never dressed.

import { facetedLower, HOUSE, HOUSE_MINI } from "../../opus-kit/houseMesh";
import type { Edition } from "../../opus-kit/edition";
import { MOUNT_MESH, n, paintFacets, random, type Paint, type Ramp } from "../../opus-kit/facets";
import { snowflake } from "../../opus-kit/winter";
import { beanie } from "./beanie";

const PINE: Ramp = ["#03170F", "#062A1A", "#0A3F27", "#0F5635", "#166F45", "#238C59", "#3DAA74"];
const BERRY: Ramp = ["#2E0407", "#520810", "#7A0D16", "#A0131E", "#C21C28", "#DC3139", "#EE5A5C"];
const SNOW = "#FFF9EE";
const PALE_MINT = "#BFE8CF";

const PAINT: Paint = {
  // Never a mix of the two (that is brown): each facet is one or the other,
  // along a slanted line low in the zone.
  ramp: (x, y) => (y + 0.34 * (0.5 - x) > 0.66 ? BERRY : PINE),
  ambient: (x, y) => 0.62 - 0.2 * x - 0.06 * y,
  relief: 0.36,
  fold: 0.1,
  edge: "#D9FFE8",
  glint: 0.4,
};

/** Around a photo: green corners above, red ones below, the same left and right. */
const MOUNT_PAINT: Paint = { ...PAINT, ramp: (_x, y) => (y < 0.5 ? PINE : BERRY), ambient: () => 0.6 };

/** Loose snow over the zone; none in the middle, where the logo stands. */
function snow(count: number, seed: number): string {
  const next = random(seed);
  let dots = "";
  for (let i = 0; i < count; i += 1) {
    const x = next() * 100;
    const y = next() * 74;
    const r = 0.35 + next() * 0.65;
    dots += `<ellipse cx='${n(x)}' cy='${n(y)}' rx='${r.toFixed(2)}' ry='${(r * 0.97).toFixed(2)}' fill-opacity='${(0.35 + next() * 0.5).toFixed(2)}'/>`;
  }
  return `<g fill='${SNOW}'>${dots}</g>`;
}

/** Knitted stitches: rows of small «v», as a pattern called `id`. */
const stitches = (id: string, w: number, h: number, light: string, dark: string) =>
  `<pattern id='${id}' width='${w}' height='${h}' patternUnits='userSpaceOnUse'>` +
  `<path d='M0 0L${w / 2} ${h * 0.72}L${w} 0' fill='none' stroke='${dark}' stroke-width='${w * 0.2}' transform='translate(0 ${h * 0.18})'/>` +
  `<path d='M0 0L${w / 2} ${h * 0.72}L${w} 0' fill='none' stroke='${light}' stroke-width='${w * 0.16}'/></pattern>`;

/** A row of jumper pattern, from rows of 1s and 0s repeated across `width`. */
function jumper(rows: readonly string[], cell: number, width: number, y: number, colour: string): string {
  const period = rows[0].length;
  const cells = Math.ceil(width / cell);
  // Centred, so both sides of the card match.
  const x0 = width / 2 - (Math.ceil(cells / 2 / period) * period + 0.5) * cell;
  let d = "";
  rows.forEach((row, r) => {
    for (let i = 0; x0 + i * cell < width; i += 1) {
      if (row[i % period] === "1") d += `M${n(x0 + i * cell)} ${n(y + r * cell)}h${cell}v${cell}h-${cell}z`;
    }
  });
  return `<path d='${d}' fill='${colour}'/>`;
}

const PEAKS = ["10000001", "11000011", "01100110", "00111100"];

/** The card with its lower part plain, as first drawn: kept to compare. */
export const WINTER_CHAMPIONS_PLAIN: Edition = {
  id: "winter-champions-plain",
  title: ["Winter", "Champions"],
  miniTitle: ["WINTER", "CHAMPIONS"],
  colors: {
    face: "#0A3F27",
    rim: "conic-gradient(from 124deg at 50% 50%, #A0131E 0%, #C21C28 16%, #FFE9E0 27%, #C21C28 38%, #8A101A 50%, #0F5635 56%, #238C59 72%, #DFF7E8 80%, #238C59 88%, #0F5635 95%, #A0131E 100%)",
    rimMini: "linear-gradient(118deg, #1C7C4D 0%, #2F9E69 30%, #C21C28 62%, #DC3139 100%)",
    innerLine: "#041C12",
    glow: "#A5202A",
    light: "255,250,238",
    last: SNOW,
    first: "#FFD9CF",
    numbers: SNOW,
    labels: PALE_MINT,
    title: [PALE_MINT, SNOW],
    miniTitle: [SNOW, SNOW],
    medallion: { fill: "#FFF9EE", ring: "#C21C28", line: "rgba(3,23,15,0.85)" },
    silhouette: PALE_MINT,
  },
  art: {
    zone: (fromRight) =>
      paintFacets(HOUSE, PAINT, { fromRight }) +
      snow(34, 5) +
      snowflake(11, 47, 5, SNOW, 0.5, 0.75) +
      snowflake(89, 38, 3.6, SNOW, 0.45, 0.6) +
      snowflake(20, 13, 3, SNOW, 0.4, 0.5),
    mount: (fromRight) => paintFacets(MOUNT_MESH, MOUNT_PAINT, { fromRight, mirror: true }),
    lower: () =>
      `<defs>${stitches("k", 7, 6, "rgba(255,255,255,.085)", "rgba(40,0,4,.2)")}` +
      `${stitches("g", 7, 6, "rgba(255,255,255,.028)", "rgba(0,14,8,.13)")}` +
      `<linearGradient id='b'><stop stop-color='#8E101A'/><stop offset='.5' stop-color='#B51A25'/><stop offset='1' stop-color='#8E101A'/></linearGradient>` +
      `<linearGradient id='p' x2='0' y2='1'><stop stop-color='#0D4C2F'/><stop offset='1' stop-color='#083822'/></linearGradient></defs>` +
      `<path fill='url(#p)' d='M0 56h292v129H0z'/><path fill='url(#g)' d='M0 56h292v129H0z'/>` +
      `<path fill='url(#b)' d='M0 0h292v56H0z'/><path fill='url(#k)' d='M0 0h292v56H0z'/>` +
      `<path fill='${SNOW}' d='M0 0h292v2H0zM0 54h292v2H0z'/>` +
      `<path fill='#041C12' opacity='.45' d='M0 56h292v2H0z'/>`,
    foot: () =>
      `<defs>${stitches("k", 7, 6, "rgba(255,255,255,.085)", "rgba(40,0,4,.2)")}` +
      `<linearGradient id='b' x2='0' y2='1'><stop stop-color='#A81722'/><stop offset='1' stop-color='#7E0D16'/></linearGradient></defs>` +
      `<path fill='url(#b)' d='M0 0h292v68H0z'/><path fill='url(#k)' d='M0 0h292v68H0z'/>` +
      jumper(PEAKS, 2.2, 292, 0, SNOW) +
      snowflake(146, 52.5, 5.4, SNOW, 0.9, 0.9),
    miniZone: () => paintFacets(HOUSE_MINI, PAINT, { edgeWidth: 1 }) + snowflake(11, 50, 7, SNOW, 1.2, 0.8),
    miniLower: () =>
      `<path fill='#0B4429' d='M0 0h100v62H0z'/><path fill='#B51A25' d='M0 0h100v24H0z'/>` +
      `<path fill='${SNOW}' d='M0 0h100v1.8H0zM0 23h100v1.8H0z'/>` +
      jumper(PEAKS, 1.9, 100, 43.5, "#DC3139"),
  },
  crown: {
    size: 130,
    big: () => beanie(false),
    mini: () => beanie(true),
    place: { width: "39%", right: "-12%", top: "-8.8%" },
    placeMini: { width: "50%", right: "-15%", top: "-11.5%" },
  },
};

/** The card in use: the facets go on under the name and the numbers. */
export const WINTER_CHAMPIONS: Edition = {
  ...WINTER_CHAMPIONS_PLAIN,
  id: "winter-champions",
  art: {
    ...WINTER_CHAMPIONS_PLAIN.art,
    ...facetedLower({
      band: ["#7E0D17", "#A81722", "#BE202C"],
      plate: ["#062C1B", "#0B4429", "#125836"],
      foot: ["#730B14", "#9A141E", "#B51A25"],
      edge: "#FFE9E0",
      lines: `<path fill='${SNOW}' d='M0 0h292v2H0zM0 54h292v2H0z'/>`,
      footLine: SNOW,
      emblem: snowflake(146, 52.5, 5.4, SNOW, 0.9, 0.9),
    }),
  },
};
