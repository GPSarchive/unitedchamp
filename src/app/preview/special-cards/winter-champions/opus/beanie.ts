// The beanie on the corner of the «Winter Champions» card: red knit with a
// green jumper stripe, a ribbed ivory cuff and a pom-pom. SVG shapes in a
// 130 × 130 box, no React. `small` leaves out what would be noise at the mini
// card's size.

import { n, random } from "../../opus-kit/facets";

const IVORY = "#FFF8EA";
const DOME = "M-37 -13C-39 -40 -25 -61 0 -61C25 -61 39 -40 37 -13Q0 -3 -37 -13Z";
const CUFF = "M-43 -20Q0 -10 43 -20Q48 -9 43 3Q0 14 -43 3Q-48 -9 -43 -20Z";

/** Points on the dome: `u` −1…1 across, `v` 0 (cuff) … 1 (top). Knit columns run up it and meet at the top. */
function onDome(u: number, v: number): [number, number] {
  const width = 38 * Math.sqrt(Math.max(0, 1 - v * v * 0.94));
  const y = -10 - 50 * v + (1 - v) * 7 * (1 - u * u) - 3 * (1 - v);
  return [u * width, y];
}

/** A closed strip across the dome between two heights. */
function strip(v0: number, v1: number, colour: string): string {
  const row = (v: number) => Array.from({ length: 13 }, (_, i) => onDome(-1.06 + (2.12 * i) / 12, v));
  const points = [...row(v0), ...row(v1).reverse()];
  return `<path d='M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z' fill='${colour}'/>`;
}

function knit(): string {
  // Columns of small «v» stitches, over everything on the dome.
  const columns = 15;
  const rows = 13;
  let light = "";
  let dark = "";
  for (let c = 0; c < columns; c += 1) {
    const u0 = -1 + (2 * c) / columns;
    const u1 = -1 + (2 * (c + 1)) / columns;
    const um = (u0 + u1) / 2;
    for (let r = 0; r < rows; r += 1) {
      const v = r / rows;
      const [ax, ay] = onDome(u0, v + 0.06);
      const [bx, by] = onDome(um, v);
      const [cx, cy] = onDome(u1, v + 0.06);
      light += `M${n(ax)} ${n(ay)}L${n(bx)} ${n(by)}`;
      dark += `M${n(bx)} ${n(by)}L${n(cx)} ${n(cy)}`;
    }
  }
  return (
    `<path d='${light}' stroke='#fff' stroke-opacity='.2' stroke-width='1.3' fill='none' stroke-linecap='round'/>` +
    `<path d='${dark}' stroke='#3A0005' stroke-opacity='.26' stroke-width='1.3' fill='none' stroke-linecap='round'/>`
  );
}

/** Ivory zigzag on the green stripe. */
function zigzag(v0: number, v1: number): string {
  const points = Array.from({ length: 21 }, (_, i) => onDome(-1 + (2 * i) / 20, i % 2 ? v1 : v0));
  return `<path d='M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}' fill='none' stroke='${IVORY}' stroke-width='2' stroke-linejoin='round'/>`;
}

function ribs(count: number): string {
  let dark = "";
  let light = "";
  for (let i = 0; i <= count; i += 1) {
    const u = -1 + (2 * i) / count;
    // Closer together toward the sides: the cuff goes round.
    const x = 43 * Math.sin((u * Math.PI) / 2);
    const sag = 9 * (1 - (x / 43) ** 2);
    dark += `M${n(x)} ${n(-19 + sag * 0.9)}Q${n(x * 1.05)} -8 ${n(x)} ${n(2 + sag * 0.95)}`;
    light += `M${n(x + 2.1)} ${n(-17 + sag * 0.9)}Q${n(x * 1.05 + 2.1)} -8 ${n(x + 2.1)} ${n(sag * 0.95)}`;
  }
  return (
    `<path d='${dark}' fill='none' stroke='#A8997E' stroke-opacity='.6' stroke-width='1.3'/>` +
    `<path d='${light}' fill='none' stroke='#fff' stroke-width='1.6' stroke-opacity='.9'/>`
  );
}

function pompom(small: boolean): string {
  const next = random(23);
  let tufts = "";
  for (let i = 0; i < 16; i += 1) {
    const a = (Math.PI * 2 * i) / 16;
    tufts += `<circle cx='${n(Math.cos(a) * 10.4)}' cy='${n(-70 + Math.sin(a) * 10.4)}' r='${n(3.6 + next() * 1.2)}'/>`;
  }
  let hairs = "";
  if (!small) {
    for (let i = 0; i < 70; i += 1) {
      const a = next() * Math.PI * 2;
      const r = Math.sqrt(next()) * 10;
      const len = 2.5 + next() * 2.5;
      const x = Math.cos(a) * r;
      const y = -70 + Math.sin(a) * r;
      hairs += `M${n(x)} ${n(y)}l${n(Math.cos(a) * len)} ${n(Math.sin(a) * len)}`;
    }
  }
  return (
    `<g fill='url(#pom)'><circle cx='0' cy='-70' r='12'/>${tufts}</g>` +
    `<path d='${hairs}' stroke='#B9AC92' stroke-opacity='.55' stroke-width='.9' stroke-linecap='round'/>`
  );
}

export function beanie(small: boolean): string {
  return (
    `<defs><clipPath id='dome'><path d='${DOME}'/></clipPath>` +
    `<linearGradient id='red' gradientUnits='userSpaceOnUse' x1='-38' y1='0' x2='38' y2='0'>` +
    `<stop stop-color='#D42A34'/><stop offset='.35' stop-color='#E23A41'/><stop offset='1' stop-color='#93101B'/></linearGradient>` +
    `<linearGradient id='side' gradientUnits='userSpaceOnUse' x1='-38' y1='0' x2='38' y2='0'>` +
    `<stop stop-color='#000' stop-opacity='.16'/><stop offset='.3' stop-color='#fff' stop-opacity='.1'/>` +
    `<stop offset='.6' stop-color='#000' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.36'/></linearGradient>` +
    `<linearGradient id='fold' gradientUnits='userSpaceOnUse' x1='0' y1='-24' x2='0' y2='-8'>` +
    `<stop stop-color='#2A0004' stop-opacity='0'/><stop offset='1' stop-color='#2A0004' stop-opacity='.6'/></linearGradient>` +
    `<linearGradient id='wool' gradientUnits='userSpaceOnUse' x1='-44' y1='0' x2='44' y2='0'>` +
    `<stop stop-color='#EFE6D2'/><stop offset='.32' stop-color='${IVORY}'/><stop offset='1' stop-color='#C9BDA2'/></linearGradient>` +
    `<radialGradient id='pom' gradientUnits='userSpaceOnUse' cx='-4' cy='-75' r='20'>` +
    `<stop stop-color='#FFFDF6'/><stop offset='.55' stop-color='#F3EBDA'/><stop offset='1' stop-color='#C6BA9F'/></radialGradient>` +
    `<filter id='soft' x='-40%' y='-60%' width='180%' height='260%'><feGaussianBlur stdDeviation='4.2'/></filter></defs>` +
    `<g transform='translate(57 88) rotate(26.5)'>` +
    // Its shadow on the card, under the cuff.
    (small ? "" : `<path d='M-42 -6Q0 8 42 -6Q46 8 40 13Q0 24 -44 12Z' fill='#000' fill-opacity='.55' filter='url(#soft)'/>`) +
    pompom(small) +
    `<path d='${DOME}' fill='url(#red)'/><g clip-path='url(#dome)'>` +
    strip(0.3, 0.62, IVORY) +
    strip(0.345, 0.575, "#126B41") +
    zigzag(0.39, 0.53) +
    (small ? "" : knit()) +
    `<path d='${DOME}' fill='url(#side)'/><path d='${DOME}' fill='url(#fold)'/></g>` +
    `<path d='${CUFF}' fill='url(#wool)'/>${small ? "" : ribs(20)}` +
    `<path d='${CUFF}' fill='none' stroke='#6E624B' stroke-opacity='.45' stroke-width='.8'/></g>`
  );
}
