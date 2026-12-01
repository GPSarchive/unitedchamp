// A player's badges («Χαρακτηριστικά») for this season: the METAL LADDER
// (owner's choice, 2026-12-01, over the frame upgrade; design by a Fable agent
// on /preview/badges-metal, which now renders this component).
//
// Every badge is a small rectangular plate: its icon in a struck cell on the
// left, its name on the right.
//
//   · automatic tiers  — the plate's METAL says the level: tier 1 bronze,
//     tier 2 silver, tier 3 gold. The icon is the group's and never changes
//     (as in NBA 2K badges and PlayStation trophies). Dark ink on a light
//     plate, as if engraved.
//   · hand-given       — no tier, so no metal: the player cards' black onyx,
//     light ink on a dark plate (the reverse of the metals, so the two
//     families never mix at a glance). The icon's cell is the mini card's cut
//     stone (the same facet picture), the name's side is polished and plain.
//     «special» (honours) wears the cards' gold rim and a gold icon; «extra»
//     (traits) a quiet graphite rim and an ivory icon.
//
// `size="md"` is the profile size (under the player's name); `size="sm"` the
// mini size (a row on a card or a list line; icon only unless `label` is set,
// the name then sits in the tooltip and aria-label).
//
// The plate is CSS only (gradients, borders, box-shadow). The only drawings
// are the owner's icons (badgeIcons.tsx, through iconFor). Every plate keeps
// `data-badge`, `data-kind`, `data-group`, `data-tier` and `data-material`.
//
// LETTERING: the owner will design it. Everything about the label's type is
// in the one rule marked «LABEL» below; nothing else styles the text.
//
// Used by the player profile overlay (src/app/paiktes/ProfileOverlay.tsx) and
// the badge dashboard (/dashboard/xaraktiristika).

import { badgeDef, type BadgeDef } from "./catalog";
import { MANUAL_BADGE_ICONS, TIER_GROUP_ICONS, type BadgeIcon } from "./badgeIcons";
import { FACETS_MINI, OnyxFacetStyles } from "@/app/preview/paiktes-v2/[id]/onyxFinish";

/** The badge's icon: its group's for a tier, its own for a hand-given one. */
export function iconFor(def: BadgeDef): BadgeIcon | null {
  if (def.group) return TIER_GROUP_ICONS[def.group];
  return MANUAL_BADGE_ICONS[def.key] ?? null;
}

export type BadgeMaterial = "bronze" | "silver" | "gold" | "onyx-special" | "onyx-extra";

const TIER_METAL: Record<number, BadgeMaterial> = { 1: "bronze", 2: "silver", 3: "gold" };

/** What a badge's plate is made of. */
export function materialOf(def: BadgeDef): BadgeMaterial {
  if (def.kind === "tier") return TIER_METAL[def.tier ?? 1];
  return def.kind === "special" ? "onyx-special" : "onyx-extra";
}

// The player cards' rim (src/app/paiktes/MiniCard.tsx).
const GOLD_RIM = "linear-gradient(150deg,#D4AF37 0%,#FFE08A 35%,#C99A1E 65%,#FFD866 100%)";

// One band of light across a plate, the same on all three metals.
const SHEEN = "linear-gradient(108deg,rgba(255,255,255,0) 34%,rgba(255,255,255,.2) 45%,rgba(255,255,255,0) 57%)";

const CSS = `
.mb{--h:34px;--icon:19px;position:relative;display:inline-flex;flex:none;height:var(--h);padding:1px;border-radius:3px;background:var(--rim);box-shadow:0 1px 0 rgba(0,0,0,.6),0 4px 7px -3px rgba(0,0,0,.7);vertical-align:middle}
.mb-face{display:flex;align-items:stretch;min-width:0;border-radius:2px;overflow:hidden;box-shadow:inset 0 1px 0 var(--hi),inset 0 -1px 0 var(--lo),inset 1px 0 0 var(--side-hi),inset -1px 0 0 var(--side-lo);color:var(--ink)}
.mb-face{background:var(--face)}
.mb-icon{display:grid;place-items:center;flex:none;width:calc(var(--h) - 2px);color:var(--icon-ink,var(--ink))}
.mb-icon svg{display:block;width:var(--icon);height:var(--icon);filter:var(--icon-edge,none)}
.mb[data-label] .mb-icon{box-shadow:inset -1px 0 0 var(--groove),1px 0 0 var(--groove-hi)}
/* The icon's cell: on a metal a shallow struck well; on onyx the cards' cut
   stone (the facet picture from onyxFinish, by class), left alone here. */
.mb[data-label]:not([data-material^="onyx"]) .mb-icon{background:var(--well)}

/* LABEL — the only rule that styles the badge's name. Plain on purpose: one
   weight of the page font, no gradient, outline or shadow. */
.mb-label{display:flex;align-items:center;padding:0 11px 0 10px;font-size:12px;font-weight:600;line-height:1;letter-spacing:.07em;text-transform:uppercase;white-space:nowrap}

.mb[data-size="sm"]{--h:20px;--icon:13px;border-radius:2px;box-shadow:0 1px 0 rgba(0,0,0,.6),0 2px 4px -2px rgba(0,0,0,.7)}
.mb[data-size="sm"] .mb-face{border-radius:1px}
.mb[data-size="sm"] .mb-icon{width:26px}
.mb[data-size="sm"][data-label] .mb-icon{width:20px}
.mb[data-size="sm"] .mb-label{padding:0 7px 0 6px;font-size:10px;letter-spacing:.06em}

.mb[data-material="bronze"]{
  --rim:linear-gradient(160deg,#F3CBA8 0%,#B87443 36%,#5E3013 100%);
  --face:${SHEEN},linear-gradient(180deg,#DDA076 0%,#C68554 20%,#AE6C3D 54%,#93562C 84%,#A96A3A 100%);
  --ink:#2A1205;--hi:rgba(255,228,200,.6);--lo:rgba(45,18,3,.5);--side-hi:rgba(255,228,200,.22);--side-lo:rgba(45,18,3,.25);
  --well:linear-gradient(180deg,rgba(58,22,3,.34),rgba(58,22,3,.16));--groove:rgba(45,18,3,.5);--groove-hi:rgba(255,222,190,.35);
  --icon-edge:drop-shadow(0 1px 0 rgba(255,222,190,.4))}
.mb[data-material="silver"]{
  --rim:linear-gradient(160deg,#FFFFFF 0%,#AEB5BD 36%,#4F555C 100%);
  --face:${SHEEN},linear-gradient(180deg,#F2F4F6 0%,#D8DCE1 20%,#B8BEC5 54%,#959CA4 84%,#B2B8BF 100%);
  --ink:#14171B;--hi:rgba(255,255,255,.85);--lo:rgba(20,24,30,.45);--side-hi:rgba(255,255,255,.3);--side-lo:rgba(20,24,30,.22);
  --well:linear-gradient(180deg,rgba(24,28,36,.26),rgba(24,28,36,.1));--groove:rgba(20,24,30,.45);--groove-hi:rgba(255,255,255,.5);
  --icon-edge:drop-shadow(0 1px 0 rgba(255,255,255,.55))}
.mb[data-material="gold"]{
  --rim:linear-gradient(160deg,#FFF7D2 0%,#D9B43C 36%,#7C5C0D 100%);
  --face:${SHEEN},linear-gradient(180deg,#FCEBA6 0%,#F1CE5E 20%,#DAB43B 54%,#BB9321 84%,#D6B03E 100%);
  --ink:#2B1D02;--hi:rgba(255,250,220,.8);--lo:rgba(60,40,0,.45);--side-hi:rgba(255,250,220,.3);--side-lo:rgba(60,40,0,.22);
  --well:linear-gradient(180deg,rgba(74,50,0,.3),rgba(74,50,0,.12));--groove:rgba(60,40,0,.45);--groove-hi:rgba(255,248,210,.5);
  --icon-edge:drop-shadow(0 1px 0 rgba(255,248,210,.5))}

.mb[data-material^="onyx"]{
  --face:linear-gradient(180deg,#1D1D22 0%,#111114 46%,#09090B 100%);
  --ink:#F3EFE6;--hi:rgba(255,255,255,.09);--lo:rgba(0,0,0,.7);--side-hi:rgba(255,255,255,.04);--side-lo:rgba(0,0,0,.4);
  --groove-hi:rgba(0,0,0,0)}
.mb[data-material="onyx-special"]{--rim:${GOLD_RIM};--icon-ink:#E8C860;--groove:rgba(212,175,55,.5)}
.mb[data-material="onyx-extra"]{--rim:linear-gradient(160deg,#9A978F 0%,#45454B 40%,#2B2B30 100%);--icon-ink:#F3EFE6;--groove:rgba(243,239,230,.16)}
`;

/** The plates' stylesheet (hoisted and deduplicated by React via `href`). */
export function PlayerBadgeStyles() {
  return (
    <>
      <OnyxFacetStyles mini />
      <style href="player-badges" precedence="medium">
        {CSS}
      </style>
    </>
  );
}

/** One plate. Render PlayerBadgeStyles once on the page when using it alone. */
export function PlayerBadge({
  def,
  size = "md",
  label = size === "md",
  as: Tag = "span",
}: {
  def: BadgeDef;
  size?: "sm" | "md";
  /** Print the badge's name next to the icon (default: profile size yes, mini no). */
  label?: boolean;
  as?: "span" | "li";
}) {
  const Icon = iconFor(def);
  const material = materialOf(def);
  const onyx = material.startsWith("onyx");
  return (
    <Tag
      className="mb"
      data-badge={def.key}
      data-kind={def.kind}
      data-group={def.group}
      data-tier={def.tier}
      data-material={material}
      data-size={size}
      data-label={label ? "" : undefined}
      title={label ? def.description : `${def.label} — ${def.description}`}
      aria-label={label ? undefined : def.label}
    >
      <span className="mb-face">
        {Icon ? (
          <span className={`mb-icon ${onyx ? FACETS_MINI : ""}`}>
            <Icon aria-hidden />
          </span>
        ) : null}
        {label ? <span className="mb-label">{def.label}</span> : null}
      </span>
    </Tag>
  );
}

/** A player's badges as a row of plates. */
export default function PlayerBadges({
  badges,
  className = "",
  size = "md",
  label,
}: {
  /** Keys from catalog.ts; unknown keys are skipped. */
  badges: readonly string[] | undefined;
  className?: string;
  size?: "sm" | "md";
  label?: boolean;
}) {
  const defs = (badges ?? []).map(badgeDef).filter((d) => d !== null);
  if (defs.length === 0) return null;
  return (
    <>
      <PlayerBadgeStyles />
      <ul
        aria-label="Χαρακτηριστικά σεζόν"
        className={`flex flex-wrap ${size === "sm" ? "gap-1" : "gap-2"} ${className}`}
      >
        {defs.map((d) => (
          <PlayerBadge key={d.key} def={d} size={size} label={label} as="li" />
        ))}
      </ul>
    </>
  );
}
