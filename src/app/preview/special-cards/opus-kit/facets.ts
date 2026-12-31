// Folded-paper facets as an SVG picture: the surface the special cards are
// made of (see ../legend/v1/legendFinish.tsx, where the idea comes from),
// written once for the four editions of this set. An edition brings its own
// mesh and colours; the light, the fold inside each facet and the lines on
// the edges are worked out here.
//
// Plain data and strings, no React. Everything is deterministic (no
// Math.random), so the server and the browser draw the same picture.

import { MOUNT } from "../photoMount";

export type Point = readonly [number, number];

export type Facet = {
  /** Its corners, three or more. */
  at: readonly Point[];
  /** Which way it leans (x, y; each -1…1). A facet that leans toward the light is bright. */
  lean: Point;
  /** Brighter (+) or darker (−) than the light alone makes it. */
  lift?: number;
};

export type Mesh = { w: number; h: number; facets: readonly Facet[] };

/** Colours from dark to light, evenly spaced. */
export type Ramp = readonly string[];

export type Paint = {
  /** The colours at a spot of the zone (0…1 across and down). */
  ramp: (x: number, y: number) => Ramp;
  /** How bright the surface is at a spot before the lean counts (0…1). */
  ambient: (x: number, y: number) => number;
  /** How much the lean counts. */
  relief: number;
  /** How much a facet shades across itself. */
  fold: number;
  /** Colour of the facets' edge lines. */
  edge: string;
  /** Strongest an edge line gets, around the brightest facets (0…1). */
  glint: number;
};

// ───────────────────────────────────────────────────────────────────────
// Numbers and colours
// ───────────────────────────────────────────────────────────────────────

export const n = (k: number) => String(Math.round(k * 10) / 10);
const n2 = (k: number) => String(Math.round(k * 100) / 100);
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Between two colours: `a` at 0, `b` at 1. */
export function mix(a: string, b: string, t: number): string {
  const to = channels(b);
  const k = clamp01(t);
  return `#${channels(a)
    .map((c, i) => Math.round(c + (to[i] - c) * k).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** The colour of a ramp at a brightness 0…1. */
export function tone(ramp: Ramp, value: number): string {
  const v = clamp01(value) * (ramp.length - 1);
  const i = Math.min(ramp.length - 2, Math.floor(v));
  return mix(ramp[i], ramp[i + 1], v - i);
}

/** Two ramps of the same length mixed into one. */
export const blend = (a: Ramp, b: Ramp, t: number): Ramp => a.map((c, i) => mix(c, b[i], t));

/** A repeatable stream of numbers 0…1. */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────────────────────────────────────────────────────────────────────
// Meshes
// ───────────────────────────────────────────────────────────────────────

/** The left side of the frame every special card keeps around a photo (../photoMount). */
export const MOUNT_MESH: Mesh = {
  w: MOUNT.w,
  h: MOUNT.h,
  facets: MOUNT.facets.map(([a, b, c, x, y]) => ({ at: [a, b, c].map((i) => MOUNT.points[i]), lean: [x, y] as const })),
};

// ───────────────────────────────────────────────────────────────────────
// Painting
// ───────────────────────────────────────────────────────────────────────

const outline = (at: readonly Point[]) => `M${at.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`;

/**
 * The mesh as SVG shapes. `fromRight` lights it from the other side — the big
 * card fades between the two as it is tilted. `mirror` paints the facets once
 * more, flipped onto the right, with the same light and shade but the colours
 * of the side they land on. `id` keeps two paintings in one picture apart.
 */
export function paintFacets(
  mesh: Mesh,
  paint: Paint,
  { fromRight = false, edgeWidth = 0.3, mirror = false, id = "f" }: { fromRight?: boolean; edgeWidth?: number; mirror?: boolean; id?: string } = {},
): string {
  const lightX = fromRight ? 0.7 : -0.7;
  const lightY = -0.7;
  let gradients = "";
  const shapes: { value: number; path: string }[] = [];

  const add = ({ at, lean: [leanX, leanY], lift = 0 }: Facet, key: string, flipped: boolean) => {
    const cx = at.reduce((sum, [x]) => sum + x, 0) / at.length;
    const cy = at.reduce((sum, [, y]) => sum + y, 0) / at.length;
    const facing = leanX * lightX + leanY * lightY;
    const across = cx / mesh.w;
    const down = cy / mesh.h;
    const value = paint.ambient(fromRight ? 1 - across : across, down) + paint.relief * facing + lift;
    const ramp = paint.ramp(flipped ? 1 - across : across, down);

    // Lighter on the side nearer the light: a folded sheet, not flat paper.
    const length = Math.hypot(leanX, leanY) || 1;
    const sign = facing >= 0 ? 1 : -1;
    const ux = (leanX / length) * sign;
    const uy = (leanY / length) * sign;
    const along = at.map(([x, y]) => (x - cx) * ux + (y - cy) * uy);
    const far = Math.min(...along);
    const near = Math.max(...along);
    const flip = (x: number) => (flipped ? mesh.w - x : x);

    gradients +=
      `<linearGradient id='${key}' gradientUnits='userSpaceOnUse' ` +
      `x1='${n(flip(cx + ux * far))}' y1='${n(cy + uy * far)}' x2='${n(flip(cx + ux * near))}' y2='${n(cy + uy * near)}'>` +
      `<stop stop-color='${tone(ramp, value - paint.fold)}'/><stop offset='1' stop-color='${tone(ramp, value + paint.fold)}'/></linearGradient>`;
    const glint = Math.min(paint.glint, Math.max(0.05, 0.05 + (value - 0.5) * 1.4));
    shapes.push({
      value,
      path: `<path d='${outline(at.map(([x, y]) => [flip(x), y] as const))}' fill='url(#${key})' stroke-opacity='${n2(glint)}'/>`,
    });
  };

  mesh.facets.forEach((facet, i) => {
    add(facet, `${id}${i}`, false);
    if (mirror) add(facet, `${id}m${i}`, true);
  });

  // Darkest first, so the bright facets' lines end up on top.
  shapes.sort((p, q) => p.value - q.value);
  return (
    `<defs>${gradients}</defs>` +
    `<g stroke='${paint.edge}' stroke-width='${edgeWidth}' stroke-linejoin='round'>${shapes.map((s) => s.path).join("")}</g>`
  );
}

/** SVG shapes as a CSS `url("data:…")` picture, stretched over its box. */
export function picture(w: number, h: number, content: string): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'>${content}</svg>`;
  return `url("data:image/svg+xml,${svg.replace(/%/g, "%25").replace(/#/g, "%23")}")`;
}
