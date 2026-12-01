// The home page's top players: a "broadcast stage". One stage, and the four categories take
// turns on it like a TV leaders graphic:
//
//   · a rail on top names the four categories; the live one is lit and its
//     bar runs like a story bar while it is on air;
//   · on stage the category's top three stand as a podium: #1 big in the
//     middle, #2 and #3 smaller at its sides (bottoms on one floor line, the
//     side cards turned a little towards the middle), with the deciding
//     number under each card;
//   · hand-over: the outgoing three gather into one pile behind their #1 and
//     the pile slides off; the next category's pile slides in from the other
//     side and fans out into the podium, while its numbers count up from zero
//     and land with the cards.
//
// One tempo (TEMPO / EASE below): three phases — gather, push, land — each
// starting a hair before the previous one lands. Everything that belongs to a
// phase starts and lands with it: the three cards, the plates, the numbers,
// the story bar. No springs or overshoot.
//
// It plays by itself (pausing while off-screen, while the tab is hidden and
// while the pointer or a finger is on it); the rail jumps to a category, the
// arrows (wide screens) and a swipe/drag on the stage step through them.
// Under prefers-reduced-motion the podium simply stands still and the rail
// switches it in place.
//
// Everything that moves is a Web Animation of transform and opacity (run by
// the compositor, so a busy main thread can't stutter it); between moves the
// poses sit in plain inline styles. React renders the cards once (all four
// categories) and the groups never re-render after that: which one is live
// (aria-hidden, inert, shown or hidden) is set directly on the DOM, so a
// hand-over costs React only the rail's four tabs.
//
// Smoothness (measured 2026-12-01): a group that turns from `visibility:
// hidden` to visible costs a style recalc of its whole subtree plus the first
// paint of three heavy cards (≈50 ms on a mid phone). So that work never
// happens mid-motion: a hand-over first shows the incoming pile at opacity 0
// (will-change keeps it painted), waits two frames for that paint, and only
// then starts moving; the outgoing group fades by opacity and is then dropped
// with content-visibility (cheap). The first pile is warmed as soon as the
// cards mount, so the entrance doesn't pay for it either.
//
// Cards are ProfileTriggers: inside a <ProfileHost> a click throws the card
// into the profile overlay, as on every page with the new cards; outside one
// they are plain links to `<profileBase>?player=ID`.
"use client";

import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SkinnedBigCard } from "@/app/preview/special-cards/SkinnedCards";
import { ProfileTrigger } from "@/app/paiktes/ProfileHost";
import type { Board, CategoryKey } from "./topPlayersData";

// ───────────────────────────────────────────────────────────────────────
// Constants
// ───────────────────────────────────────────────────────────────────────

const CATEGORY: Record<CategoryKey, { label: string; unit: string; unitTitle: string }> = {
  goals: { label: "Σκόρερ", unit: "Γκολ", unitTitle: "Γκολ" },
  assists: { label: "Ασίστ", unit: "Ασίστ", unitTitle: "Ασίστ" },
  mvp: { label: "MVP", unit: "MVP", unitTitle: "Βραβεία MVP" },
  best_gk: { label: "Τερματοφύλακες", unit: "Τερμ.", unitTitle: "Βραβεία καλύτερου τερματοφύλακα" },
};

/** The card's own (unscaled) size; on stage it is only ever scaled down. */
const CARD_W = 320;
const CARD_H = 448;

/** How long a category stays on air once it has landed (seconds). */
const DWELL = 6.5;

/**
 * The one tempo of the stage (seconds). A hand-over is gather → push → land,
 * each phase starting OVERLAP before the previous one lands, so the motion
 * never stops dead in between and never rushes.
 */
const TEMPO = {
  /** Podium → pile; the plates drop and the story bar empties with it. */
  gather: 0.45,
  /** The two piles cross the stage as one strip. */
  push: 0.8,
  /** Pile → podium; plates rise and numbers count up, all landing together. */
  land: 0.8,
  overlap: 0.12,
  /** Rail labels rising in one after another (entrance). */
  stagger: 0.06,
} as const;


const isBrowser = typeof window !== "undefined";
const useIsoLayoutEffect = isBrowser ? useLayoutEffect : useEffect;

// ───────────────────────────────────────────────────────────────────────
// Stage geometry
// ───────────────────────────────────────────────────────────────────────

type Pose = { x: number; y: number; scale: number; rotation: number; rotationY: number };

type Layout = {
  narrow: boolean;
  /** Podium poses by rank index 0..2. */
  slots: Pose[];
  /** The same three cards gathered into one pile behind #1. */
  piles: Pose[];
  /** Plates' x by rank index, and the shared line their bottoms sit on (so the numbers share a baseline). */
  plateX: number[];
  baseline: number;
  /** How far a pile travels when it leaves or arrives. */
  travel: number;
  height: number;
  /** Vertical centre of #1, for the arrows. */
  middle: number;
  /** Room for the arrows beside the outer cards. */
  arrows: boolean;
};

function computeLayout(sw: number): Layout {
  const narrow = sw < 520;
  const mid = sw < 960;
  // #2/#3 relative to #1, and how far their centres sit from the middle as a
  // share of #1's width (on phones they tuck a little behind #1).
  const sideRatio = narrow ? 0.72 : 0.78;
  const spread = narrow ? 0.7 : mid ? 0.92 : 1.08;
  const bleed = narrow ? 14 : 0; // phones: the outer cards may use the page gutter
  const s1 = Math.min(1, (sw + bleed) / (2 * CARD_W * (spread + sideRatio / 2)));
  const s2 = s1 * sideRatio;
  const w1 = CARD_W * s1;
  const d = w1 * spread;
  const top = narrow ? 10 : 18;
  const turn = narrow ? 10 : 14;
  // Bottoms on one floor line: the side cards stand lower by the height they lack.
  const sideY = top + CARD_H * (s1 - s2);

  const slots: Pose[] = [
    { x: 0, y: top, scale: s1, rotation: 0, rotationY: 0 },
    { x: -d, y: sideY, scale: s2, rotation: 0, rotationY: turn },
    { x: d, y: sideY, scale: s2, rotation: 0, rotationY: -turn },
  ];
  // #1 steps back a touch in the pile (and forward again as the pile fans out).
  const piles: Pose[] = [
    { x: 0, y: top, scale: s1 * 0.97, rotation: 0, rotationY: 0 },
    { x: -w1 * 0.08, y: top + w1 * 0.03, scale: s1 * 0.95, rotation: -6, rotationY: 0 },
    { x: w1 * 0.07, y: top + w1 * 0.02, scale: s1 * 0.95, rotation: 5, rotationY: 0 },
  ];
  const plateGap = narrow ? 12 : 20;
  // Height of #1's number (40px / 64px type, leading 1 — see the plates' classes).
  const numberH = sw < 736 ? 40 : 64; // stage = viewport − 32px, so 736 ⇔ the md breakpoint
  const baseline = top + CARD_H * s1 + plateGap + numberH;
  return {
    narrow,
    slots,
    piles,
    plateX: [0, -d, d],
    baseline,
    travel: Math.min(Math.max(sw * 0.5, w1 * 1.2), 460),
    height: Math.round(baseline + (narrow ? 10 : 16)),
    middle: top + (CARD_H * s1) / 2,
    arrows: sw / 2 - (d + (CARD_W * s2) / 2) >= 56,
  };
}

/**
 * The eases, as CSS timing functions (the motion runs as Web Animations).
 * move = ease-in-out quart, land = ease-out quart; the count-up uses the same
 * land curve in JS (landCurve) so the numbers arrive with the cards.
 */
const EASE = {
  /** Things that start and stop in place (gather, push, story bar emptying). */
  move: "cubic-bezier(0.76, 0, 0.24, 1)",
  /** Things that arrive and settle (fan, plates, numbers, entrance, drag snap-back). */
  land: "cubic-bezier(0.25, 1, 0.5, 1)",
  /** The two piles' cross-fade (sine in / out). */
  fadeIn: "cubic-bezier(0.61, 1, 0.88, 1)",
  fadeOut: "cubic-bezier(0.12, 0, 0.39, 0)",
} as const;
const landCurve = (t: number) => 1 - Math.pow(1 - t, 4);

const AT_PUSH = TEMPO.gather - TEMPO.overlap;

// ───────────────────────────────────────────────────────────────────────
// Motion
// ───────────────────────────────────────────────────────────────────────
//
// Every move is a Web Animation of `transform` / `opacity`, which Chrome and
// Safari run on the compositor: the cards keep gliding even while the page's
// main thread is busy (on the home page it restyles and re-layerizes every
// frame for the navbar and calendar animations — see the 2026-12-01 report).
// Poses are written as full transform strings with every function present,
// so a keyframe pair always interpolates function by function.

const r3 = (n: number) => Math.round(n * 1000) / 1000;
const cardTf = (p: Pose) =>
  `perspective(1100px) translate(-50%, 0%) translate3d(${r3(p.x)}px, ${r3(p.y)}px, 0px) rotate(${r3(p.rotation)}deg) rotateY(${r3(p.rotationY)}deg) scale(${r3(p.scale)})`;
const plateTf = (x: number, y: number) => `translate(-50%, -100%) translate3d(${r3(x)}px, ${r3(y)}px, 0px)`;
const groupTf = (x: number, y = 0) => `translate3d(${r3(x)}px, ${r3(y)}px, 0px)`;

type Style = { transform?: string; opacity?: number };

/**
 * One choreography (the entrance, a hand-over, a snap-back): a set of Web
 * Animations that share one start time, plus a few main-thread steps (calls
 * at a time, per-frame ticks for the count-up). It is built paused — each
 * animation already shows its first keyframe — and `play()` starts them all on
 * the same frame. `finish()` lands everything in its end state at once (used
 * when something interrupts it), writes the end styles inline and drops the
 * animations, so the DOM is left in plain inline styles between shows.
 */
class Show {
  private anims: Animation[] = [];
  private ends: (() => void)[] = [];
  private calls: { at: number; fn: () => void; done: boolean }[] = [];
  private ticks: ((t: number) => void)[] = [];
  private total = 0;
  private raf = 0;
  private start = 0;
  done = false;

  constructor(private onDone: () => void) {}

  /** Animate `el` through `frames` from `at` for `duration` seconds; `end` is written inline when the show ends. */
  frames(el: HTMLElement, frames: Keyframe[], at: number, duration: number, easing: string, end: Style) {
    const a = el.animate(frames, { duration: duration * 1000, delay: at * 1000, easing, fill: "both" });
    a.pause();
    this.anims.push(a);
    this.ends.push(() => {
      if (end.transform != null) el.style.transform = end.transform;
      if (end.opacity != null) el.style.opacity = String(end.opacity);
    });
    this.total = Math.max(this.total, at + duration);
  }

  add(el: HTMLElement, from: Style, to: Style, at: number, duration: number, easing: string) {
    this.frames(el, [from as Keyframe, to as Keyframe], at, duration, easing, to);
  }

  call(at: number, fn: () => void) {
    this.calls.push({ at, fn, done: false });
  }

  /** Run `fn(elapsedSeconds)` every frame while the show plays (main thread). */
  tick(fn: (t: number) => void) {
    this.ticks.push(fn);
  }

  private step(t: number) {
    for (const c of this.calls) {
      if (!c.done && c.at <= t) {
        c.done = true;
        c.fn();
      }
    }
    for (const f of this.ticks) f(Math.min(t, this.total));
  }

  play() {
    if (this.done) return;
    const now = Number(document.timeline.currentTime ?? performance.now());
    this.start = now;
    for (const a of this.anims) a.startTime = now;
    const loop = (ts: number) => {
      const t = (ts - this.start) / 1000;
      if (t >= this.total) return this.finish();
      this.step(t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  finish() {
    if (this.done) return;
    this.done = true;
    cancelAnimationFrame(this.raf);
    this.step(Infinity);
    for (const f of this.ends) f();
    for (const a of this.anims) a.cancel();
    this.onDone();
  }
}

// ───────────────────────────────────────────────────────────────────────
// Component
// ───────────────────────────────────────────────────────────────────────

export default function TopPlayersStage({
  boards: allBoards,
  profileBase = "/",
}: {
  boards: Board[];
  /** Page the card links point at (`<base>?player=ID`): the page that hosts the ProfileHost. */
  profileBase?: string;
}) {
  const boards = useMemo(() => allBoards.filter((b) => b.rows.length > 0), [allBoards]);
  const count = boards.length;

  const [active, setActive] = useState(0);
  const [layout, setLayout] = useState<Layout | null>(null);
  /** Mount the cards only when the section comes near (their photos load eagerly). */
  const [near, setNear] = useState(false);
  const [reduced, setReduced] = useState(false);
  const baseId = useId();

  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const groupRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLElement | null)[][]>([]);
  const plateRefs = useRef<(HTMLElement | null)[][]>([]);
  const numberRefs = useRef<(HTMLElement | null)[][]>([]);
  const railItemRefs = useRef<(HTMLElement | null)[]>([]);
  const fillRefs = useRef<(HTMLElement | null)[]>([]);

  const activeRef = useRef(0);
  const layoutRef = useRef<Layout | null>(null);
  /** The choreography running (or prepared and about to run). */
  const showRef = useRef<Show | null>(null);
  /** The two-frame wait before a prepared show starts moving. */
  const startRafRef = useRef(0);
  /** The live story bar. */
  const progressRef = useRef<Animation | null>(null);
  /** Each group's current x (a drag moves the live one). */
  const groupXRef = useRef<number[]>([]);
  const enteredRef = useRef(false);
  const entranceStartedRef = useRef(false);
  const reducedRef = useRef(false);
  /** Reasons to hold the show: any one true pauses the story bar. */
  const holdRef = useRef({ offscreen: true, hidden: false, hover: false, touch: false, focus: false, profile: false });
  const dragRef = useRef<{ id: number; x0: number; y0: number; t0: number; dx: number; on: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  // ── helpers reading refs (stable) ────────────────────────────────────

  const cardsOf = (g: number) => (cardRefs.current[g] ?? []).filter(Boolean) as HTMLElement[];
  const platesOf = (g: number) => (plateRefs.current[g] ?? []).filter(Boolean) as HTMLElement[];

  const held = () => {
    const h = holdRef.current;
    return h.offscreen || h.hidden || h.hover || h.touch || h.focus || h.profile;
  };

  const syncHold = useCallback(() => {
    const p = progressRef.current;
    if (!p) return;
    if (held()) p.pause();
    else if (p.playState === "paused") p.play();
  }, []);

  /**
   * How a group is drawn. cold = not rendered at all (content-visibility skips
   * its cards' style, layout and paint, so hiding it is cheap and it adds
   * nothing to each frame); warm = painted but transparent (will-change keeps
   * an opacity-0 layer painted), ready to move without a paint; live = on air.
   */
  const setShown = useCallback((g: number, state: "cold" | "warm" | "live") => {
    const group = groupRefs.current[g];
    if (!group) return;
    const s = group.style;
    s.setProperty("content-visibility", state === "cold" ? "hidden" : "visible");
    s.visibility = state === "cold" ? "hidden" : "visible";
    s.opacity = state === "live" ? "1" : "0";
    s.willChange = state === "cold" ? "auto" : "transform, opacity";
  }, []);

  /** Which group the page reads as the live tab panel (a11y + focus), set on the DOM, not through React. */
  const setLive = useCallback((g: number, live: boolean) => {
    const group = groupRefs.current[g];
    if (!group) return;
    group.setAttribute("aria-hidden", live ? "false" : "true");
    group.inert = !live;
  }, []);

  const setGroupX = (g: number, x: number, y = 0) => {
    const group = groupRefs.current[g];
    if (group) group.style.transform = groupTf(x, y);
    groupXRef.current[g] = x;
  };

  /** Write a plate's number only when the shown integer changes (each write = a text relayout + repaint). */
  const writeNumber = (el: HTMLElement, v: number) => {
    const s = String(v);
    if (el.textContent !== s) el.textContent = s;
  };

  /** Put category g on stage at rest: podium, plates, final numbers. */
  const placeAtRest = useCallback((g: number) => {
    const L = layoutRef.current;
    if (!L || !groupRefs.current[g]) return;
    setGroupX(g, 0);
    cardsOf(g).forEach((el, r) => {
      el.style.transform = cardTf(L.slots[r]);
    });
    platesOf(g).forEach((el, r) => {
      el.style.transform = plateTf(L.plateX[r], L.baseline);
      el.style.opacity = "1";
    });
    const rows = boards[g]?.rows ?? [];
    (numberRefs.current[g] ?? []).forEach((el, r) => {
      if (el) writeNumber(el, rows[r]?.value ?? 0);
    });
  }, [boards]);

  /** Put category g's three cards into a pile, plates down, ready to be dealt. */
  const placeAsPile = useCallback((g: number) => {
    const L = layoutRef.current;
    if (!L || !groupRefs.current[g]) return;
    setGroupX(g, 0);
    cardsOf(g).forEach((el, r) => {
      el.style.transform = cardTf(L.piles[r]);
    });
    platesOf(g).forEach((el, r) => {
      el.style.transform = plateTf(L.plateX[r], L.baseline + 14);
      el.style.opacity = "0";
    });
  }, []);

  /**
   * The landing phase of category g: plates rise and numbers count up, and
   * (unless the caller animates the cards itself) the pile fans out into the
   * podium — one duration, one curve, one start, so all land on the same frame.
   */
  const addLand = useCallback(
    (show: Show, g: number, at: number, withCards = true) => {
      const L = layoutRef.current!;
      if (withCards) {
        cardsOf(g).forEach((el, r) => {
          show.add(el, { transform: cardTf(L.piles[r]) }, { transform: cardTf(L.slots[r]) }, at, TEMPO.land, EASE.land);
        });
      }
      platesOf(g).forEach((el, r) => {
        show.add(
          el,
          { transform: plateTf(L.plateX[r], L.baseline + 14), opacity: 0 },
          { transform: plateTf(L.plateX[r], L.baseline), opacity: 1 },
          at,
          TEMPO.land,
          EASE.land,
        );
      });
      const rows = boards[g]?.rows ?? [];
      const nums = numberRefs.current[g] ?? [];
      nums.forEach((el) => el && writeNumber(el, 0));
      show.tick((t) => {
        const k = landCurve(Math.min(1, Math.max(0, (t - at) / TEMPO.land)));
        nums.forEach((el, r) => el && writeNumber(el, Math.round((rows[r]?.value ?? 0) * k)));
      });
    },
    [boards],
  );

  /** Finish whatever is running (or waiting to run) at once, landing it in its end state. */
  const finishRunning = () => {
    cancelAnimationFrame(startRafRef.current);
    showRef.current?.finish();
  };

  /** Start a prepared show after two frames, so the paint of what was just shown happens while nothing moves. */
  const startSoon = (show: Show) => {
    cancelAnimationFrame(startRafRef.current);
    startRafRef.current = requestAnimationFrame(() => {
      startRafRef.current = requestAnimationFrame(() => {
        if (showRef.current === show) show.play();
      });
    });
  };

  // ── story bar ────────────────────────────────────────────────────────

  const goRef = useRef<(to: number, dir: 1 | -1) => void>(() => {});

  const stopProgress = () => {
    progressRef.current?.cancel();
    progressRef.current = null;
  };

  const startProgress = useCallback(
    (g: number) => {
      stopProgress();
      const fill = fillRefs.current[g];
      if (!fill || count < 2 || reducedRef.current) return;
      fill.style.transform = "scaleX(0)";
      const a = fill.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
        duration: DWELL * 1000,
        easing: "linear",
        fill: "forwards",
      });
      if (held()) a.pause();
      a.onfinish = () => {
        if (progressRef.current === a) goRef.current((g + 1) % count, 1);
      };
      progressRef.current = a;
    },
    [count],
  );

  // ── hand-over ────────────────────────────────────────────────────────

  const go = useCallback(
    (to: number, dir: 1 | -1, flung = false) => {
      if (!layoutRef.current || !entranceStartedRef.current) return;
      finishRunning(); // land the entrance or a hand-over still running
      const from = activeRef.current;
      if (to === from) return;
      // How far the story bar had run (1 when it ran out and called us).
      const p = progressRef.current;
      const barAt = p ? (p.playState === "finished" ? 1 : Math.min(1, Number(p.currentTime ?? 0) / (DWELL * 1000))) : 0;
      activeRef.current = to;
      setActive(to); // re-renders the rail only (the groups are memoised on their data)
      setLive(from, false);
      setLive(to, true);

      const fromFill = fillRefs.current[from];
      if (reducedRef.current) {
        stopProgress();
        if (fromFill) fromFill.style.transform = "scaleX(0)";
        setShown(from, "cold");
        placeAtRest(to);
        setShown(to, "live");
        return;
      }

      const L = layoutRef.current;
      const outGroup = groupRefs.current[from]!;
      const inGroup = groupRefs.current[to]!;
      // A drag may have moved the podium already: the strip pushes from there.
      const x0 = groupXRef.current[from] ?? 0;

      // Prepare the incoming pile off stage, painted but transparent.
      placeAsPile(to);
      setGroupX(to, x0 + dir * L.travel);
      setShown(to, "warm");

      const show = new Show(() => {
        if (showRef.current === show) showRef.current = null;
        setShown(from, "cold");
        placeAsPile(from);
        startProgress(to);
      });
      showRef.current = show;

      // 1 · gather: the side cards fold behind #1, #1 steps back, the plates
      // drop and the story bar empties — all in one beat.
      cardsOf(from).forEach((el, r) => {
        show.add(el, { transform: cardTf(L.slots[r]) }, { transform: cardTf(L.piles[r]) }, 0, TEMPO.gather, EASE.move);
      });
      platesOf(from).forEach((el, r) => {
        show.add(
          el,
          { transform: plateTf(L.plateX[r], L.baseline), opacity: 1 },
          { transform: plateTf(L.plateX[r], L.baseline + 12), opacity: 0 },
          0,
          TEMPO.gather,
          EASE.move,
        );
      });
      if (fromFill) show.add(fromFill, { transform: `scaleX(${r3(barAt)})` }, { transform: "scaleX(0)" }, 0, TEMPO.gather, EASE.move);
      stopProgress(); // after the bar's own animation took over its current width

      // 2 · push, like a broadcast wipe: both piles move as one strip (same
      // duration, same curve), the new one fading in over the first half
      // exactly as the old one fades out over the second. A fling pushes at once.
      const atPush = flung ? 0 : AT_PUSH;
      const half = TEMPO.push / 2;
      const xOut = x0 - dir * L.travel;
      show.add(outGroup, { transform: groupTf(x0) }, { transform: groupTf(xOut) }, atPush, TEMPO.push, EASE.move);
      show.add(inGroup, { transform: groupTf(x0 + dir * L.travel) }, { transform: groupTf(0) }, atPush, TEMPO.push, EASE.move);
      show.add(inGroup, { opacity: 0 }, { opacity: 1 }, atPush, half, EASE.fadeIn);
      show.add(outGroup, { opacity: 1 }, { opacity: 0 }, atPush + half, half, EASE.fadeOut);
      groupXRef.current[to] = 0;
      groupXRef.current[from] = xOut;
      // Faded out: stop painting it (cheap, see setShown) instead of carrying it through the landing.
      show.call(atPush + TEMPO.push, () => setShown(from, "cold"));

      // 3 · land: the pile fans out into the podium, numbers counting with it.
      addLand(show, to, atPush + TEMPO.push - TEMPO.overlap);

      startSoon(show);
    },
    [addLand, placeAsPile, placeAtRest, setLive, setShown, startProgress],
  );
  goRef.current = go;

  const step = useCallback(
    (dir: 1 | -1, flung = false) => {
      if (count < 2) return;
      go((activeRef.current + dir + count) % count, dir, flung);
    },
    [count, go],
  );

  // ── entrance ─────────────────────────────────────────────────────────

  const playEntrance = useCallback(() => {
    if (entranceStartedRef.current || !layoutRef.current) return;
    if (!cardsOf(0).length) return;
    entranceStartedRef.current = true;
    const g = activeRef.current;
    const rail = railItemRefs.current.filter(Boolean) as HTMLElement[];

    if (reducedRef.current) {
      rail.forEach((el) => {
        el.style.visibility = "visible";
        el.style.opacity = "1";
      });
      placeAtRest(g);
      setShown(g, "live");
      enteredRef.current = true;
      return;
    }

    const L = layoutRef.current;
    const group = groupRefs.current[g]!;
    placeAsPile(g);
    setGroupX(g, 0, 90);
    setShown(g, "warm"); // already warm since the cards mounted; this just makes sure
    const show = new Show(() => {
      if (showRef.current === show) showRef.current = null;
      enteredRef.current = true;
      startProgress(g);
    });
    showRef.current = show;

    // Rail labels rise in one after another (the home headings' fade-and-rise).
    rail.forEach((el, i) => {
      el.style.visibility = "visible";
      show.frames(
        el,
        [
          { transform: "translate3d(0px, 14px, 0px)", opacity: 0 },
          { transform: "translate3d(0px, 0px, 0px)", opacity: 1 },
        ],
        i * TEMPO.stagger,
        TEMPO.land,
        EASE.land,
        { transform: "none", opacity: 1 },
      );
    });
    // The pile rises onto the stage, squaring up as it comes, and fans out
    // into the podium as it arrives (one animation per card, two segments).
    const atLand = TEMPO.push - TEMPO.overlap;
    show.add(group, { transform: groupTf(0, 90), opacity: 0 }, { transform: groupTf(0, 0), opacity: 1 }, 0, TEMPO.push, EASE.land);
    const total = atLand + TEMPO.land;
    cardsOf(g).forEach((el, r) => {
      const p = L.piles[r];
      show.frames(
        el,
        [
          { transform: cardTf({ ...p, rotation: p.rotation * 2.4 + (r === 0 ? -3 : 0) }), easing: EASE.land },
          { transform: cardTf(p), offset: atLand / total, easing: EASE.land },
          { transform: cardTf(L.slots[r]) },
        ],
        0,
        total,
        "linear",
        { transform: cardTf(L.slots[r]) },
      );
    });
    addLand(show, g, atLand, false);
    startSoon(show);
  }, [addLand, placeAsPile, placeAtRest, setShown, startProgress]);

  // ── effects ──────────────────────────────────────────────────────────

  // Reduced motion: read once, follow changes.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      reducedRef.current = mq.matches;
      setReduced(mq.matches);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Stage size → layout.
  useIsoLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let w = -1;
    const measure = () => {
      const next = Math.round(stage.clientWidth);
      if (next === w) return;
      w = next;
      const L = computeLayout(next);
      layoutRef.current = L;
      setLayout(L);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  // Near / on-screen / entrance.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nearIo = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          nearIo.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );
    const viewIo = new IntersectionObserver(
      ([e]) => {
        holdRef.current.offscreen = !e.isIntersecting;
        syncHold();
      },
      { threshold: 0 },
    );
    nearIo.observe(root);
    viewIo.observe(root);
    return () => {
      nearIo.disconnect();
      viewIo.disconnect();
    };
  }, [syncHold]);

  // A player profile is open (ProfileHost keeps it in ?player=): hold the show,
  // so the card the profile flies back to is still on stage when it closes.
  // ProfileHost changes the URL with pushState (no event), so check cheaply.
  useEffect(() => {
    const check = () => {
      const open = new URLSearchParams(window.location.search).has("player");
      if (open !== holdRef.current.profile) {
        holdRef.current.profile = open;
        syncHold();
      }
    };
    check();
    const timer = window.setInterval(check, 250);
    return () => window.clearInterval(timer);
  }, [syncHold]);

  // Tab hidden.
  useEffect(() => {
    const onVis = () => {
      holdRef.current.hidden = document.visibilityState === "hidden";
      syncHold();
    };
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [syncHold]);

  // Before the entrance: rail labels wait, out of sight.
  useIsoLayoutEffect(() => {
    if (entranceStartedRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    (railItemRefs.current.filter(Boolean) as HTMLElement[]).forEach((el) => {
      el.style.visibility = "hidden";
      el.style.opacity = "0";
    });
  }, []);

  // Cards mounted or stage resized: pose everything for the current state.
  useIsoLayoutEffect(() => {
    if (!near || !layout) return;
    finishRunning();
    for (let g = 0; g < count; g++) {
      const on = g === activeRef.current;
      setLive(g, on);
      if (enteredRef.current && on) {
        placeAtRest(g);
        setShown(g, "live");
      } else if (!entranceStartedRef.current && on && !reducedRef.current) {
        // The first pile waits below the stage, painted but transparent, from
        // the moment the cards mount (800px early): its first paint and raster
        // happen during the scroll, not in the entrance's first frames.
        placeAsPile(g);
        setGroupX(g, 0, 90);
        setShown(g, "warm");
      } else {
        placeAsPile(g);
        setShown(g, "cold");
      }
    }
  }, [near, layout, count, placeAsPile, placeAtRest, setLive, setShown]);

  // Decode the twelve photos and logos once, while the stage is at rest, so no
  // image is decoded in the middle of a hand-over.
  useEffect(() => {
    if (!near) return;
    const stage = stageRef.current;
    if (!stage) return;
    const run = () =>
      stage.querySelectorAll("img").forEach((img) => {
        img.decode().catch(() => {});
      });
    const hasIdle = typeof window.requestIdleCallback === "function"; // not in older Safari
    const id = hasIdle ? window.requestIdleCallback(run, { timeout: 2000 }) : window.setTimeout(run, 400);
    return () => {
      if (hasIdle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, [near]);

  // The entrance plays the first time the stage is well into view.
  useEffect(() => {
    if (!near || !layout) return;
    const stage = stageRef.current;
    if (!stage || entranceStartedRef.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          playEntrance();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(stage);
    return () => io.disconnect();
  }, [near, layout, playEntrance]);

  // Unmount: stop everything.
  useEffect(
    () => () => {
      cancelAnimationFrame(startRafRef.current);
      showRef.current?.finish();
      progressRef.current?.cancel();
    },
    [],
  );

  // ── pointer: hover hold, touch hold, swipe / drag ────────────────────

  const onPointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    holdRef.current.hover = true;
    syncHold();
  };
  const onPointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    holdRef.current.hover = false;
    syncHold();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if (e.pointerType !== "mouse") {
      holdRef.current.touch = true;
      syncHold();
    }
    dragRef.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0, on: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId || !enteredRef.current || count < 2) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        d.on = true;
        finishRunning(); // lands a hand-over or a snap-back still running
        stageRef.current?.setPointerCapture(e.pointerId);
      } else if (Math.abs(dy) > 12) {
        dragRef.current = null; // a vertical scroll, not ours
        return;
      } else return;
    }
    d.dx = dx;
    if (!reducedRef.current) {
      // The podium follows the finger with some weight.
      setGroupX(activeRef.current, dx * 0.5);
    }
  };

  const endPointer = (e: React.PointerEvent, cancelled: boolean) => {
    if (e.pointerType !== "mouse") {
      holdRef.current.touch = false;
      syncHold();
    }
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || !d.on) return;
    suppressClickRef.current = true;
    const v = d.dx / Math.max(1, performance.now() - d.t0); // px per ms
    if (!cancelled && (Math.abs(d.dx) > 56 || Math.abs(v) > 0.45)) {
      step(d.dx < 0 ? 1 : -1, true);
    } else {
      // Not far enough: the podium settles back, on the landing curve.
      const g = activeRef.current;
      const group = groupRefs.current[g];
      const x = groupXRef.current[g] ?? 0;
      if (group && x !== 0) {
        const show = new Show(() => {
          if (showRef.current === show) showRef.current = null;
        });
        show.add(group, { transform: groupTf(x) }, { transform: groupTf(0) }, 0, TEMPO.land, EASE.land);
        groupXRef.current[g] = 0;
        showRef.current = show;
        show.play();
      }
    }
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  // ── render ───────────────────────────────────────────────────────────

  if (count === 0) {
    return <p className="py-16 text-center text-3xl text-[#F3EFE6]/30">–</p>;
  }

  const showArrows = count > 1;

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label="Κορυφαίοι παίκτες της σεζόν"
      onFocusCapture={(e) => {
        // Keyboard focus holds the show; a mouse click on the rail does not.
        if (!(e.target as HTMLElement).matches(":focus-visible")) return;
        holdRef.current.focus = true;
        syncHold();
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          holdRef.current.focus = false;
          syncHold();
        }
      }}
    >
      {/* Rail: the four categories, the live one lit, its bar running. */}
      <div role="tablist" aria-label="Κατηγορία" className="mb-6 flex gap-3 sm:gap-5 md:mb-10 md:grid md:grid-cols-4 md:gap-6">
        {boards.map((b, i) => {
          const on = i === active;
          return (
            <button
              key={b.key}
              ref={(el) => {
                railItemRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              aria-selected={on}
              id={`${baseId}-tab-${i}`}
              aria-controls={`${baseId}-panel-${i}`}
              onClick={() => go(i, i > activeRef.current ? 1 : -1)}
              className="group min-w-0 flex-auto pb-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#fb923c] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0a0a14]"
            >
              <span
                className={`block truncate font-[var(--f-display)] text-[15px] font-black italic leading-tight tracking-[-0.01em] transition-colors md:text-[1.25rem] lg:text-[1.6rem] ${
                  on ? "text-white" : "text-[#F3EFE6]/40 group-hover:text-[#F3EFE6]/70"
                }`}
                // The label lights up in the same beat as the gather.
                style={{ transitionDuration: `${TEMPO.gather}s` }}
              >
                {CATEGORY[b.key].label}
              </span>
              <span aria-hidden className="relative mt-2 block h-[2px] overflow-hidden rounded-full bg-[#F3EFE6]/[0.12] md:mt-3">
                <span
                  ref={(el) => {
                    fillRefs.current[i] = el;
                  }}
                  className="absolute inset-0 origin-left bg-[#fb923c]"
                  style={{ transform: reduced && on ? "scaleX(1)" : "scaleX(0)" }}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Stage. On phones it may use the page gutter, never beyond it. */}
      <div className="-mx-4 overflow-x-clip px-4">
        <div
          ref={stageRef}
          className="relative touch-pan-y select-none"
          style={{ height: layout?.height ?? "clamp(330px, 46vw, 600px)" }}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endPointer(e, false)}
          onPointerCancel={(e) => endPointer(e, true)}
          onClickCapture={onClickCapture}
          onDragStart={(e) => e.preventDefault()}
        >
          {near &&
            boards.map((b, g) => (
              <CategoryGroup
                key={b.key}
                board={b}
                id={`${baseId}-panel-${g}`}
                tabId={`${baseId}-tab-${g}`}
                profileBase={profileBase}
                groupRef={(el) => {
                  groupRefs.current[g] = el;
                }}
                cardRef={(r, el) => {
                  (cardRefs.current[g] ??= [])[r] = el;
                }}
                plateRef={(r, el) => {
                  (plateRefs.current[g] ??= [])[r] = el;
                }}
                numberRef={(r, el) => {
                  (numberRefs.current[g] ??= [])[r] = el;
                }}
              />
            ))}

          {showArrows && layout?.arrows && (
            <>
              <ArrowButton side="left" top={layout.middle} onClick={() => step(-1)} />
              <ArrowButton side="right" top={layout.middle} onClick={() => step(1)} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

// ───────────────────────────────────────────────────────────────────────
// One category's three cards and their numbers
// ───────────────────────────────────────────────────────────────────────

type GroupProps = {
  board: Board;
  id: string;
  tabId: string;
  profileBase: string;
  groupRef: (el: HTMLDivElement | null) => void;
  cardRef: (rank: number, el: HTMLElement | null) => void;
  plateRef: (rank: number, el: HTMLElement | null) => void;
  numberRef: (rank: number, el: HTMLElement | null) => void;
};

const CategoryGroup = memo(
  function CategoryGroup({ board, id, tabId, profileBase, groupRef, cardRef, plateRef, numberRef }: GroupProps) {
    const cat = CATEGORY[board.key];
    return (
      <div
        ref={groupRef}
        role="tabpanel"
        id={id}
        aria-labelledby={tabId}
        className="absolute inset-0"
        // Shown/hidden, aria-hidden and inert are set by the stage on the DOM.
        style={{ visibility: "hidden" }}
      >
        {/* Cards: #1 drawn last so it stands in front. */}
        {board.rows
          .map((row, r) => ({ row, r }))
          .reverse()
          .map(({ row, r }) => (
            // The wrapper is what the stage moves; the trigger inside opens the
            // profile overlay (ProfileHost on the page) and its card is what flies.
            <div
              key={row.id}
              ref={(el) => cardRef(r, el)}
              className="absolute left-1/2 top-0 [&_img]:pointer-events-none"
              style={{ width: CARD_W, transformOrigin: "50% 0%" }}
            >
              <ProfileTrigger
                playerId={row.id}
                href={`${profileBase}?player=${row.id}`}
                label={`${r + 1}. ${`${row.first} ${row.last}`.trim()} · ${row.value} ${cat.unitTitle}`}
                className="block rounded-[18px] outline-none focus-visible:ring-2 focus-visible:ring-[#fb923c] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0a0a14]"
              >
                <div data-profile-card>
                  <SkinnedBigCard
                    playerId={row.id}
                    first={row.first}
                    last={row.last}
                    photo={row.photo}
                    team={row.team}
                    stats={row.stats}
                    intro={false}
                  />
                </div>
              </ProfileTrigger>
            </div>
          ))}

        {/* The deciding numbers, on one floor line under the podium. */}
        {board.rows.map((row, r) => (
          <div
            key={row.id}
            ref={(el) => plateRef(r, el)}
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 flex items-baseline gap-1.5 whitespace-nowrap md:gap-2.5"
          >
            <span className="font-mono text-[10px] tabular-nums text-[#fb923c] md:text-xs">{row.rank}</span>
            <span
              ref={(el) => numberRef(r, el)}
              className={`font-[var(--f-display)] font-black italic leading-none tracking-[-0.02em] tabular-nums ${
                r === 0
                  ? "text-[40px] text-white md:text-[64px]"
                  : "text-[28px] text-[#F3EFE6]/85 md:text-[46px]"
              }`}
              // Room for the final number from the start, so the plate (centred
              // on its x) doesn't shift sideways when the count gains a digit.
              style={{ display: "inline-block", textAlign: "right", minWidth: `${String(row.value).length}ch` }}
            >
              {row.value}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#F3EFE6]/55 md:text-[11px]">
              {cat.unit}
            </span>
          </div>
        ))}
      </div>
    );
  },
  // The ref callbacks are recreated per render but write to the same slots;
  // only the data changes what is drawn (which group is live is set on the DOM,
  // so a hand-over never re-renders the cards).
  (a, b) => a.board === b.board,
);

function ArrowButton({ side, top, onClick }: { side: "left" | "right"; top: number; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={side === "left" ? "Προηγούμενη κατηγορία" : "Επόμενη κατηγορία"}
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      className={`group absolute z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#F3EFE6]/[0.06] text-[#F3EFE6]/70 transition-colors hover:bg-[#fb923c]/[0.16] hover:text-[#fb923c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fb923c] ${
        side === "left" ? "left-0" : "right-0"
      }`}
      style={{ top }}
    >
      <Icon
        className={`h-5 w-5 transition-transform ${side === "left" ? "group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5"}`}
        strokeWidth={2.25}
      />
    </button>
  );
}
