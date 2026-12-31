// What the two winter editions share: the snowflake. SVG strings, no React.
import { n } from "./facets";

/** A six-armed snowflake of radius `r` around (x, y), drawn in lines. */
export function snowflake(x: number, y: number, r: number, colour: string, width: number, opacity = 1): string {
  let d = "";
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const at = (k: number, turn = 0, len = 0) =>
      `${n(x + Math.cos(a) * r * k + Math.cos(a + turn) * r * len)} ${n(y + Math.sin(a) * r * k + Math.sin(a + turn) * r * len)}`;
    d += `M${n(x)} ${n(y)}L${at(1)}`;
    d += `M${at(0.55, 0.95, 0.36)}L${at(0.55)}L${at(0.55, -0.95, 0.36)}`;
  }
  return `<path d='${d}' fill='none' stroke='${colour}' stroke-width='${width}' stroke-linecap='round' opacity='${opacity}'/>`;
}
