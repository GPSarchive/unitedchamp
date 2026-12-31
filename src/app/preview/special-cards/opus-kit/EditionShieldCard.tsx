// The big card of the four editions of this set: the same card as the other
// special ones (../heroes/v1/HeroShieldCard.tsx and its sisters) — our shield,
// 5:7, photo filling the card and framed by the dashboard's «Προσαρμογή», team
// logo top left, name, six numbers, title in the foot; the team logo in the
// middle when there is no photo — with everything that differs between
// editions taken from the `edition`.
//
// Cost, as for the others: every layer is painted once, the mouse only changes
// `transform` and `opacity` of ready-made layers, nothing runs while the card
// is idle.
"use client";

import { PlayerImage } from "@/app/lib/OptimizedImage";
import { isPlaceholderPhoto } from "@/app/lib/image-config";
import { CardShadow, CardStatGrid, SHIELD, Silhouette } from "@/app/preview/paiktes-v2/[id]/cardShared";
import { TILT_STYLE, useCardTilt } from "@/app/preview/paiktes-v2/[id]/useCardTilt";
import { classes, EditionStyles, type BigCardProps, type Edition } from "./edition";

const FOLLOW = "var(--tilt-ms, 600ms) cubic-bezier(0.2, 0.8, 0.2, 1)";

export default function EditionShieldCard({
  edition,
  first,
  last,
  photo,
  team,
  stats,
  intro = true,
}: BigCardProps & { edition: Edition }) {
  const tilt = useCardTilt<HTMLDivElement>({ maxDeg: 12, direction: 1, intro });
  const hasPhoto = !isPlaceholderPhoto(photo);
  const logo = team != null && !isPlaceholderPhoto(team.logo) ? team.logo : null;
  const logoAlt = team ? `Σήμα ομάδας ${team.name}` : "";
  const { colors, title } = edition;
  const c = classes(edition);

  return (
    <div
      ref={tilt.ref}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      className="relative aspect-[5/7] w-full"
      style={TILT_STYLE}
    >
      <EditionStyles edition={edition} />
      <CardShadow glow={colors.glow} />

      {/* Rim, then a hair of another colour, then the face: each the shield, each a little further in. */}
      <div aria-hidden className="absolute inset-0" style={{ clipPath: SHIELD, background: colors.rim }} />
      <div aria-hidden className="absolute inset-[2.5px]" style={{ clipPath: SHIELD, background: colors.innerLine }} />

      <div
        className="absolute inset-[4px] overflow-hidden"
        style={{ clipPath: SHIELD, background: colors.face, color: colors.last }}
      >
        {hasPhoto && (
          <PlayerImage
            src={photo}
            alt={`${first} ${last}`.trim()}
            width={640}
            height={896}
            className="absolute inset-0 h-full w-full object-cover object-top"
            priority
            animate={false}
          />
        )}

        {/* Upper zone as it is at rest (with a photo, only its corners)… */}
        <div aria-hidden className={`absolute inset-x-0 top-0 h-[55.5%] ${hasPhoto ? c.mount : c.zone}`} />
        {/* …and lit from the other side. Tilting the card fades this one in. */}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 top-0 h-[55.5%] ${hasPhoto ? c.mountTilted : c.zoneTilted}`}
          style={{
            opacity: "calc(var(--lit, 0) * (0.5 + var(--px, 0) * 0.5))",
            transition: `opacity ${FOLLOW}`,
            willChange: "opacity",
          }}
        />

        {/* Soft light that follows the mouse. The lower part covers it. */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[130%]"
          style={{
            margin: "-65% 0 0 -65%",
            background: `radial-gradient(circle, rgba(${colors.light},0.24) 0%, rgba(${colors.light},0.08) 32%, rgba(${colors.light},0) 58%)`,
            opacity: "var(--lit, 0)",
            transform: "translate3d(calc(var(--px, 0) * 38.5%), calc(var(--py, 0) * 53.8%), 0)",
            transition: `transform ${FOLLOW}, opacity 400ms ease`,
            willChange: "transform, opacity",
          }}
        />

        {/* Name band and plate, then the foot: it starts right under the numbers. */}
        <div aria-hidden className={`absolute inset-x-0 bottom-0 top-[55%] ${c.lower}`} />
        <div aria-hidden className={`absolute inset-x-0 bottom-0 top-[calc(71.2%+3.25rem)] ${c.foot}`} />

        {hasPhoto ? (
          // Team logo, top left, in a medallion.
          logo && (
            <div
              className="absolute left-[9%] top-[10%] h-12 w-12 overflow-hidden rounded-full"
              style={{
                background: colors.medallion.fill,
                border: `2px solid ${colors.medallion.ring}`,
                boxShadow: `0 0 0 1px ${colors.medallion.line}, 0 3px 8px rgba(0,0,0,0.45)`,
              }}
            >
              <PlayerImage src={logo} alt={logoAlt} width={96} height={96} className="h-full w-full object-cover" animate={false} />
            </div>
          )
        ) : (
          // No photo: the team logo stands in the middle. A plain outline only
          // if the team has no logo.
          <div
            className="absolute inset-x-[23%] top-[11%] h-[41%]"
            style={logo ? { filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.5))" } : undefined}
          >
            {logo ? (
              <PlayerImage
                src={logo}
                alt={logoAlt}
                width={320}
                height={320}
                className="h-full w-full object-contain"
                priority
                animate={false}
              />
            ) : (
              <Silhouette color={colors.silhouette} opacity={0.45} />
            )}
          </div>
        )}

        {/* Name, centred in its band. */}
        <div className="absolute inset-x-[8%] top-[55%] flex h-[13.6%] flex-col items-center justify-center text-center uppercase">
          <div className="w-full truncate text-[0.8rem] font-bold leading-none tracking-wide" style={{ color: colors.first }}>
            {first}
          </div>
          <div className="mt-1 w-full truncate text-[1.65rem] font-bold leading-none tracking-wide">
            {last || first || "—"}
          </div>
        </div>

        {/* The numbers, and the edition's title under them. */}
        <div className="absolute inset-x-0 bottom-0 top-[71.2%]" style={{ color: colors.numbers }}>
          {stats ? (
            <CardStatGrid stats={stats} soft={colors.labels} className="relative mx-[11%]" />
          ) : (
            <p className="relative mx-[10%] text-center text-[15px]" style={{ color: colors.labels }}>
              Χωρίς στατιστικά ακόμα
            </p>
          )}
          <div className="absolute inset-x-0 top-[3.98rem] text-center font-bold uppercase leading-none">
            <div className="pl-[0.18em] text-[0.8rem] tracking-[0.18em]" style={{ color: colors.title[0] }}>
              {title[0]}
            </div>
            <div
              className="mt-[3px] pl-[0.16em] tracking-[0.16em]"
              style={{ color: colors.title[1], fontSize: edition.secondLine ?? "0.8rem" }}
            >
              {title[1]}
            </div>
          </div>
        </div>
      </div>

      {edition.crown && (
        <div aria-hidden className={`pointer-events-none absolute aspect-square ${c.crown}`} style={edition.crown.place} />
      )}
    </div>
  );
}
