// «Winter Heroes»: green and snow white.
//
//   · upper zone: the facets of the other special cards in emerald (with a
//     photo: emerald corners above, snowy ones below);
//   · the name on an emerald band, the numbers on deep green, the title on a
//     snow-white foot.
//
// A true green, darker and warmer than the teal of «Ομάδα της Χρονιάς», so the
// two are not mixed up in a list.

import { facetedLower, HOUSE, HOUSE_MINI } from "../../opus-kit/houseMesh";
import type { Edition } from "../../opus-kit/edition";
import { MOUNT_MESH, paintFacets, type Paint, type Ramp } from "../../opus-kit/facets";
import { snowflake } from "../../opus-kit/winter";

const EMERALD: Ramp = ["#02170D", "#042B19", "#07452A", "#0B653C", "#12874F", "#25A968", "#58CC90"];
const ICE: Ramp = ["#5E9C80", "#83B89F", "#A8D2BD", "#C9E8D8", "#E2F6EB", "#F4FCF8", "#FFFFFF"];

const SNOW = "#F3FCF7";
const MINT = "#A9F0C6";
const FOREST = "#07452A";

const PAINT: Paint = {
  ramp: (_x, y) => (y < 0.5 ? EMERALD : ICE),
  ambient: () => 0.62,
  relief: 0.34,
  fold: 0.09,
  edge: "#E4FFF1",
  glint: 0.6,
};

/** Without a photo: green all over, lit from the upper left. */
const ZONE_PAINT: Paint = { ...PAINT, ramp: () => EMERALD, ambient: (x, y) => 0.68 - 0.22 * x - 0.06 * y, relief: 0.38, glint: 0.5 };

/** The card with its lower part plain, as first drawn: kept to compare. */
export const WINTER_HEROES_PLAIN: Edition = {
  id: "winter-heroes-plain",
  title: ["Winter", "Heroes"],
  miniTitle: ["WINTER", "HEROES"],
  colors: {
    face: FOREST,
    rim: "conic-gradient(from 124deg at 50% 50%, #0F7A47 0%, #25A968 16%, #F3FCF7 29%, #7FDCA9 40%, #128A50 58%, #4CC488 72%, #EAFBF2 80%, #25A968 90%, #0F7A47 100%)",
    rimMini: "linear-gradient(150deg, #25A968 0%, #E4FAEE 36%, #189A5B 66%, #7FDCA9 100%)",
    innerLine: "#032113",
    glow: "#1FA060",
    light: "214,255,232",
    last: "#FFFFFF",
    first: "#C9F7DB",
    numbers: "#FFFFFF",
    labels: MINT,
    title: ["#0B653C", "#043320"],
    miniTitle: ["#FFFFFF", "#07452A"],
    medallion: { fill: "#F3FCF7", ring: "#25A968", line: "rgba(3,33,19,0.85)" },
    silhouette: MINT,
  },
  art: {
    zone: (fromRight) => paintFacets(HOUSE, ZONE_PAINT, { fromRight }),
    mount: (fromRight) => paintFacets(MOUNT_MESH, PAINT, { fromRight, mirror: true }),
    lower: () =>
      `<defs><linearGradient id='b'><stop stop-color='#0A5C37'/><stop offset='.5' stop-color='#0E7646'/><stop offset='1' stop-color='#0A5C37'/></linearGradient>` +
      `<linearGradient id='p' x2='0' y2='1'><stop stop-color='#074A2C'/><stop offset='1' stop-color='#053B23'/></linearGradient>` +
      `<linearGradient id='h'><stop stop-color='#58CC90'/><stop offset='.5' stop-color='#F3FCF7'/><stop offset='1' stop-color='#58CC90'/></linearGradient></defs>` +
      `<path fill='url(#p)' d='M0 56h292v129H0z'/><path fill='url(#b)' d='M0 0h292v56H0z'/>` +
      `<path fill='url(#h)' d='M0 0h292v2H0z'/><path fill='url(#h)' opacity='.55' d='M0 55h292v1.2H0z'/>`,
    foot: () =>
      `<defs><linearGradient id='s' x2='0' y2='1'><stop stop-color='#FFFFFF'/><stop offset='1' stop-color='#BFE6D0'/></linearGradient></defs>` +
      `<path fill='#8FCFAE' d='M0 6C40 -1 78 1 118 6S196 10 236 4S280 3 292 6V68H0z'/>` +
      `<path fill='url(#s)' d='M0 9C36 6 70 2.5 112 7.5S188 13 226 7.5S274 5 292 8V68H0z'/>` +
      snowflake(146, 53, 5.4, "#12874F", 0.9, 0.95),
    miniZone: () => paintFacets(HOUSE_MINI, ZONE_PAINT, { edgeWidth: 1 }),
    miniLower: () =>
      `<path fill='#0E7646' d='M0 0h100v62H0z'/><path fill='#E4FAEE' d='M0 0h100v1.8H0z'/>` +
      `<path fill='${SNOW}' d='M0 25C16 21.5 30 22 46 24.6S80 26.4 100 23.4V62H0z'/>`,
  },
};

/** The card in use: the facets go on under the name and the numbers. */
export const WINTER_HEROES: Edition = {
  ...WINTER_HEROES_PLAIN,
  id: "winter-heroes",
  art: {
    ...WINTER_HEROES_PLAIN.art,
    ...facetedLower({
      band: ["#08502F", "#0C6A3F", "#117C4A"],
      plate: ["#03301C", "#06452A", "#0B5936"],
      foot: ["#BFE3D0", "#E2F5EA", "#FFFFFF"],
      edge: "#E4FFF1",
      lines: `<path fill='#A9F0C6' d='M0 0h292v2H0z'/><path fill='#A9F0C6' fill-opacity='.5' d='M0 55h292v1.2H0z'/>`,
      footLine: "#FFFFFF",
      emblem: snowflake(146, 53, 5.4, "#12874F", 0.9, 0.95),
    }),
  },
};
