import { describe, expect, it } from "vitest";
import type { StatTuple } from "@/app/preview/paiktes-v2/model";
import { ALL_BADGES, badgeDef, isManualBadgeKey, seasonBadges, tierBadges } from "./catalog";

// [matches, wins, goals, assists, mvp, best_gk, yellow, red, blue]
const s = (o: Partial<{ matches: number; goals: number; assists: number; mvp: number; gk: number }>): StatTuple => [
  o.matches ?? 0,
  0,
  o.goals ?? 0,
  o.assists ?? 0,
  o.mvp ?? 0,
  o.gk ?? 0,
  0,
  0,
  0,
];

describe("tierBadges", () => {
  it("gives nothing without numbers or below every threshold", () => {
    expect(tierBadges(null)).toEqual([]);
    expect(tierBadges(s({ matches: 19, goals: 19, assists: 19, mvp: 4, gk: 4 }))).toEqual([]);
  });

  it("reaches a tier at exactly its number", () => {
    expect(tierBadges(s({ goals: 20 }))).toEqual(["finisher"]);
    expect(tierBadges(s({ goals: 50 }))).toEqual(["nazario"]);
    expect(tierBadges(s({ goals: 80 }))).toEqual(["goal-machine"]);
    expect(tierBadges(s({ mvp: 5 }))).toEqual(["rising-star"]);
    expect(tierBadges(s({ gk: 10 }))).toEqual(["the-wall"]);
    expect(tierBadges(s({ matches: 60 }))).toEqual(["legend"]);
  });

  it("keeps only the highest tier of each group, in group order", () => {
    expect(tierBadges(s({ matches: 45, goals: 120, assists: 52, mvp: 21, gk: 6 }))).toEqual([
      "goal-machine",
      "maestro",
      "goat",
      "number-1",
      "veteran",
    ]);
  });
});

describe("seasonBadges", () => {
  it("adds hand-given badges after the tiers, in catalog order, without duplicates", () => {
    expect(seasonBadges(s({ goals: 25 }), ["the-vision", "hellas-international", "the-vision"])).toEqual([
      "finisher",
      "hellas-international",
      "the-vision",
    ]);
  });

  it("drops unknown keys and never lets a tier be given by hand", () => {
    expect(seasonBadges(null, ["goat", "not-a-badge", "bull"])).toEqual(["bull"]);
  });
});

describe("catalog", () => {
  it("has unique keys that fit the database check", () => {
    const keys = ALL_BADGES.map((b) => b.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(key).toMatch(/^[a-z0-9_-]{1,40}$/);
  });

  it("has 15 tier badges and 14 hand-given ones", () => {
    expect(ALL_BADGES.filter((b) => b.kind === "tier")).toHaveLength(15);
    expect(ALL_BADGES.filter((b) => isManualBadgeKey(b.key))).toHaveLength(14);
    expect(badgeDef("goat")).toMatchObject({ kind: "tier", group: "mvp", tier: 3 });
  });
});
