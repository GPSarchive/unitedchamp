// The facets of the existing special cards (the cut of «Θρύλος» and ΤΟΤΜ, see
// ../toty/v1/totyFinish.tsx), so this set has the same background as they do
// and only the colours differ. Also the same cut, faint, for the lower part.

import { paintFacets, type Mesh, type Paint, type Ramp } from "./facets";

type Cut = {
  w: number;
  h: number;
  points: readonly (readonly [number, number])[];
  /** Three point indices, then which way the facet leans (x, y; each -1…1). */
  facets: readonly (readonly [number, number, number, number, number])[];
};

const mesh = ({ w, h, points, facets }: Cut): Mesh => ({
  w,
  h,
  facets: facets.map(([a, b, c, x, y]) => ({ at: [points[a], points[b], points[c]], lean: [x, y] as const })),
});

/** Big card, upper zone: 100 × 76. */
export const HOUSE: Mesh = mesh({
  w: 100,
  h: 76,
  points: [
    [0, 0], [100, 0], [100, 76], [0, 76], [27.5, 0], [54, 0], [75.3, 0], [20.1, 76], [38.9, 76], [65, 76],
    [77.9, 76], [0, 15.3], [0, 35.5], [0, 54.5], [100, 17.2], [100, 35.5], [100, 52.8], [34.3, 25.7],
    [56.2, 18.5], [11.4, 18.6], [71, 57.8], [40.6, 48.3], [31.9, 65.1], [90.9, 20.5], [54.1, 53.1],
    [77.1, 30.8], [17.5, 46.3], [82.9, 63.5], [66, 8.3], [84.1, 50], [46.2, 66.1], [64.8, 41.6], [90.1, 34.9],
    [65.7, 68.2], [43.1, 6.7], [94.5, 66.3], [88.8, 7], [14.6, 69.6], [7.2, 60.2],
  ],
  facets: [
    [15, 16, 32, -0.48, -0.09], [30, 22, 21, -0.31, 0.18], [22, 30, 8, 0.6, -0.68], [22, 26, 21, -0.57, 0.16],
    [26, 17, 21, 0.81, 0.38], [37, 26, 22, 0.35, 0.54], [18, 31, 21, 0.75, -0.56], [17, 18, 21, 0.49, 0.24],
    [18, 25, 31, -0.12, -0.82], [4, 19, 0, -0.37, 0.62], [19, 4, 17, -0.89, 0.26], [19, 26, 12, 0.75, -0.58],
    [26, 19, 17, -0.17, -0.76], [36, 6, 1, -0.11, -0.44], [14, 36, 1, -0.43, -0.51], [16, 29, 32, -0.51, 0.17],
    [29, 25, 32, -0.21, 0.59], [31, 29, 20, 0.74, -0.67], [25, 29, 31, -0.67, 0.22], [24, 31, 20, 0.21, -0.52],
    [31, 24, 21, 0.69, -0.01], [24, 30, 21, 0.42, 0.39], [33, 24, 20, -0.7, -0.68], [24, 33, 30, -0.32, 0.51],
    [7, 22, 8, -0.42, 0.11], [7, 37, 22, 0.88, 0.03], [37, 7, 3, 0.72, 0.41], [26, 13, 12, 0.46, -0.78],
    [18, 34, 5, 0.68, 0.04], [34, 18, 17, 0.42, 0.04], [34, 4, 5, -0.09, 0.64], [4, 34, 17, -0.3, 0.32],
    [6, 28, 5, -0.75, 0.25], [28, 18, 5, -0.39, 0.7], [18, 28, 25, -0.33, 0.8], [36, 28, 6, -0.22, -0.62],
    [19, 11, 0, -0.28, 0.46], [11, 19, 12, 0.06, 0.36], [23, 36, 14, -0.82, -0.06], [25, 23, 32, -0.59, 0.31],
    [28, 23, 25, 0.5, -0.2], [23, 28, 36, -0.81, 0.44], [23, 14, 15, 0.04, -0.45], [23, 15, 32, -0.59, 0.4],
    [10, 35, 2, -0.08, 0.85], [35, 16, 2, 0.14, -0.35], [35, 29, 16, -0.3, -0.19], [9, 33, 10, -0.35, 0.01],
    [30, 9, 8, -0.28, -0.3], [33, 9, 30, 0.77, 0.26], [38, 26, 37, 0.54, 0.2], [38, 13, 26, 0.7, 0.18],
    [13, 38, 3, 0.07, 0.62], [38, 37, 3, -0.18, -0.68], [27, 35, 10, -0.17, -0.87], [27, 33, 20, 0.21, 0.49],
    [33, 27, 10, 0.35, 0.8], [29, 27, 20, -0.39, -0.29], [35, 27, 29, 0.05, 0.42],
  ],
});

/** Mini card, upper zone: 100 × 84. */
export const HOUSE_MINI: Mesh = mesh({
  w: 100,
  h: 84,
  points: [
    [0, 0], [100, 0], [100, 84], [0, 84], [43.4, 0], [40.7, 84], [60.7, 84], [0, 46.1], [100, 33.6],
    [23.8, 52.2], [49.5, 19.8], [79.7, 12.4], [67.1, 56.6], [18.9, 14.7],
  ],
  facets: [
    [11, 4, 1, -0.56, -0.31], [4, 11, 10, 0.45, 0.45], [8, 11, 1, -0.12, -0.81], [11, 12, 10, -0.6, 0.11],
    [12, 11, 8, -0.32, 0.38], [12, 8, 2, 0.21, 0.61], [13, 7, 0, 0.64, 0.52], [4, 13, 0, -0.19, -0.72],
    [13, 4, 10, 0.58, 0.08], [6, 12, 2, -0.37, 0.17], [12, 6, 5, 0.82, -0.17], [9, 13, 10, -0.81, -0.01],
    [13, 9, 7, 0.15, 0.48], [12, 9, 10, -0.82, -0.13], [9, 12, 5, -0.21, -0.28], [9, 5, 3, -0.71, -0.61],
    [7, 9, 3, -0.04, -0.95],
  ],
});

/** The cut over a `w` × `h` box, in one narrow ramp: text has to read on it. */
function sheet(id: string, ramp: Ramp, edge: string, w: number, h: number): string {
  const paint: Paint = { ramp: () => ramp, ambient: () => 0.5, relief: 0.55, fold: 0.12, edge, glint: 0.2 };
  return `<svg width='${w}' height='${h}' viewBox='0 0 100 76' preserveAspectRatio='none'>${paintFacets(HOUSE, paint, { id, edgeWidth: 0.25 })}</svg>`;
}

/**
 * Name band, plate and foot cut into the same facets, each in its own colours
 * (dark to light). `lines` and `emblem` are drawn on top.
 */
export function facetedLower(o: { band: Ramp; plate: Ramp; foot: Ramp; edge: string; lines: string; footLine: string; emblem: string }) {
  return {
    lower: () =>
      `<defs><clipPath id='cb'><path d='M0 0h292v56H0z'/></clipPath><clipPath id='cp'><path d='M0 56h292v129H0z'/></clipPath></defs>` +
      `<g clip-path='url(#cp)'>${sheet("p", o.plate, o.edge, 292, 185)}</g><g clip-path='url(#cb)'>${sheet("b", o.band, o.edge, 292, 185)}</g>${o.lines}`,
    foot: () => `${sheet("t", o.foot, o.edge, 292, 100)}<path fill='${o.footLine}' d='M0 0h292v1.6H0z'/>${o.emblem}`,
  };
}
