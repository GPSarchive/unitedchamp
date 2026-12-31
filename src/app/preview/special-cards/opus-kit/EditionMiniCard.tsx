// The small card of the four editions of this set, for list rows. Flat and
// still like MiniCard (there are hundreds on a page) — no tilt, no effects,
// nothing that moves. It is the big card made small: the photo in its corner
// mounts (or the team logo on the edition's own picture) on top, the
// edition's title on the lower part.
"use client";

import { PlayerImage } from "@/app/lib/OptimizedImage";
import { isPlaceholderPhoto } from "@/app/lib/image-config";
import { SHIELD } from "@/app/preview/paiktes-v2/[id]/cardShared";
import { classes, EditionStyles, type Edition, type MiniCardProps } from "./edition";

export default function EditionMiniCard({ edition, photo, logo, initial }: MiniCardProps & { edition: Edition }) {
  const hasPhoto = !isPlaceholderPhoto(photo);
  const hasLogo = !isPlaceholderPhoto(logo);
  const { colors } = edition;
  const title = edition.miniTitle ?? edition.title;
  const c = classes(edition);
  return (
    <div className="relative aspect-[5/7] w-full">
      <EditionStyles edition={edition} mini />
      <div aria-hidden className="absolute inset-0" style={{ clipPath: SHIELD, background: colors.rimMini }} />
      <div className="absolute inset-[1.5px] overflow-hidden" style={{ clipPath: SHIELD, background: colors.face }}>
        {hasPhoto ? (
          <>
            <PlayerImage
              src={photo}
              alt=""
              width={112}
              height={157}
              className="absolute inset-0 h-full w-full object-cover object-top"
              animate={false}
            />
            <div aria-hidden className={`absolute inset-x-0 top-0 h-[56%] ${c.miniMount}`} />
          </>
        ) : (
          <div aria-hidden className={`absolute inset-x-0 top-0 h-[57%] ${c.miniZone}`} />
        )}
        <div aria-hidden className={`absolute inset-x-0 bottom-0 top-[55.7%] ${c.miniLower}`} />
        {/* The edition's title. Drawn as a picture, so it keeps its place and
            size whatever the card's width. */}
        <svg aria-hidden viewBox="0 0 100 140" className="absolute inset-0 h-full w-full" fontWeight={700} textAnchor="middle">
          <text x="50.5" y="96.6" fontSize="12.5" letterSpacing="1" fill={colors.miniTitle[0]}>
            {title[0]}
          </text>
          <text x="50.5" y="115" fontSize="12.5" letterSpacing="0.7" fill={colors.miniTitle[1]}>
            {title[1]}
          </text>
        </svg>
        {hasPhoto ? null : hasLogo ? (
          <div className="absolute inset-x-[21%] top-[8%] h-[43%]">
            <PlayerImage src={logo} alt="" width={80} height={80} className="h-full w-full object-contain" animate={false} />
          </div>
        ) : (
          <div aria-hidden className="absolute inset-x-0 top-[13%] text-center text-2xl font-bold" style={{ color: colors.silhouette }}>
            {initial}
          </div>
        )}
      </div>
      {edition.crown && (
        <div aria-hidden className={`pointer-events-none absolute aspect-square ${c.miniCrown}`} style={edition.crown.placeMini} />
      )}
    </div>
  );
}
