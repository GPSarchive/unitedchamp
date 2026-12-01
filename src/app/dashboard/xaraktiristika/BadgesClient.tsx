// The «Χαρακτηριστικά» dashboard: this season's player badges.
//
//   · find a player by name, team or badge;
//   · each row shows what the player shows on the profile;
//   · «Επεξεργασία» opens the player: the automatic tiers as they stand (from
//     this season's numbers, read-only) and the special / extra badges as
//     toggles. A toggle saves at once; it is optimistic and rolled back if
//     the server action fails.
"use client";

import { useMemo, useState } from "react";
import { foldText } from "@/app/preview/paiktes-v2/model";
import PlayerBadges from "@/app/lib/badges/PlayerBadges";
import { badgeDef, EXTRA_BADGES, seasonBadges, SPECIAL_BADGES, TIER_GROUPS } from "@/app/lib/badges/catalog";
import { setPlayerBadge } from "./actions";
import type { BadgePlayer, BadgesDashboardData } from "./data";

const STEP = 60;
const ALL = "";
const ANY_BADGE = "__any__";

const fullName = (p: BadgePlayer) => `${p.last} ${p.first}`.trim() || `Παίκτης #${p.id}`;

const fieldClass =
  "rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#D4AF37] focus:outline-none";

function Toggle({
  on,
  busy,
  disabled,
  label,
  title,
  onClick,
}: {
  on: boolean;
  busy: boolean;
  disabled: boolean;
  label: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      title={title}
      disabled={disabled || busy}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm transition-colors disabled:cursor-not-allowed ${
        busy ? "opacity-60" : disabled ? "opacity-40" : ""
      } ${
        on
          ? "border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#0a0a14]"
          : "border-white/15 text-white/80 hover:border-white/40"
      }`}
    >
      {label}
    </button>
  );
}

export default function BadgesClient({ season, teams, players, tableMissing }: BadgesDashboardData) {
  const [manualById, setManualById] = useState<Record<number, string[]>>(() =>
    Object.fromEntries(players.map((p) => [p.id, p.manual])),
  );
  const [busy, setBusy] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [teamId, setTeamId] = useState(ALL);
  const [badgeFilter, setBadgeFilter] = useState(ALL);
  const [openId, setOpenId] = useState<number | null>(null);
  const [shown, setShown] = useState(STEP);

  const teamsById = useMemo(() => new Map(teams.map((t) => [t.id, t] as const)), [teams]);
  const badgesOf = (p: BadgePlayer) => seasonBadges(p.stats, manualById[p.id] ?? []);

  const filtered = useMemo(() => {
    const q = foldText(query.trim());
    return players.filter((p) => {
      if (teamId !== ALL && !p.teamIds.includes(Number(teamId))) return false;
      if (q && !foldText(`${p.last} ${p.first} ${p.first} ${p.last}`).includes(q)) return false;
      if (badgeFilter !== ALL) {
        const keys = seasonBadges(p.stats, manualById[p.id] ?? []);
        if (badgeFilter === ANY_BADGE ? keys.length === 0 : !keys.includes(badgeFilter)) return false;
      }
      return true;
    });
  }, [players, query, teamId, badgeFilter, manualById]);

  async function toggle(playerId: number, badge: string) {
    const key = `${playerId}:${badge}`;
    if (busy.has(key)) return;
    const before = manualById[playerId] ?? [];
    const on = !before.includes(badge);
    setError(null);
    setBusy((s) => new Set(s).add(key));
    setManualById((m) => ({ ...m, [playerId]: on ? [...before, badge] : before.filter((b) => b !== badge) }));
    const res = await setPlayerBadge({ playerId, badge, on }).catch((err: unknown) => ({
      success: false as const,
      error: err instanceof Error ? err.message : "Άγνωστο σφάλμα.",
    }));
    if (!res.success) {
      // Roll back this one badge only; other toggles may have landed meanwhile.
      setManualById((m) => {
        const now = m[playerId] ?? [];
        return { ...m, [playerId]: on ? now.filter((b) => b !== badge) : [...now, badge] };
      });
      setError(res.error);
    }
    setBusy((s) => {
      const next = new Set(s);
      next.delete(key);
      return next;
    });
  }

  if (!season) {
    return (
      <div className="p-4 text-white md:p-6">
        <h1 className="text-2xl font-semibold">Χαρακτηριστικά παικτών</h1>
        <p className="mt-4 text-white/70">Δεν υπάρχει ενεργή σεζόν. Τα χαρακτηριστικά δίνονται μόνο για την ενεργή σεζόν.</p>
      </div>
    );
  }

  const visible = filtered.slice(0, shown);

  return (
    <div className="min-w-0 p-4 text-white md:p-6">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-2xl font-semibold">Χαρακτηριστικά παικτών</h1>
        <span className="text-sm text-white/60">Σεζόν {season.display}</span>
      </header>

      {tableMissing ? (
        <p className="mt-4 rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-100">
          Ο πίνακας player_badges δεν υπάρχει ακόμη. Τρέξτε το migrations/add-player-badges.sql στη Supabase. Μέχρι
          τότε φαίνονται μόνο τα αυτόματα χαρακτηριστικά.
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-100">
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(STEP);
          }}
          placeholder="Αναζήτηση παίκτη"
          aria-label="Αναζήτηση παίκτη"
          className={`${fieldClass} min-w-0 flex-1 basis-56`}
        />
        <select
          value={teamId}
          onChange={(e) => {
            setTeamId(e.target.value);
            setShown(STEP);
          }}
          aria-label="Ομάδα"
          className={`${fieldClass} min-w-0 flex-1 basis-44`}
        >
          <option value={ALL}>Όλες οι ομάδες</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          value={badgeFilter}
          onChange={(e) => {
            setBadgeFilter(e.target.value);
            setShown(STEP);
          }}
          aria-label="Χαρακτηριστικό"
          className={`${fieldClass} min-w-0 flex-1 basis-44`}
        >
          <option value={ALL}>Όλοι οι παίκτες</option>
          <option value={ANY_BADGE}>Με χαρακτηριστικό</option>
          <optgroup label="Αυτόματα">
            {TIER_GROUPS.flatMap((g) => g.tiers).map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </optgroup>
          <optgroup label="Ειδικά">
            {SPECIAL_BADGES.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label}
              </option>
            ))}
          </optgroup>
          <optgroup label="Επιπλέον">
            {EXTRA_BADGES.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <p className="mt-3 text-sm text-white/60">
        {filtered.length === 1 ? "1 παίκτης" : `${filtered.length} παίκτες`}
      </p>

      <ul className="mt-2 divide-y divide-white/10 border-y border-white/10">
        {visible.map((p) => {
          const open = openId === p.id;
          const manual = manualById[p.id] ?? [];
          const teamNames = p.teamIds.map((id) => teamsById.get(id)?.name).filter(Boolean).join(" · ");
          return (
            <li key={p.id} className="py-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-48">
                  <div className="truncate font-medium">{fullName(p)}</div>
                  <div className="truncate text-xs text-white/50">{teamNames || "Χωρίς ομάδα τη σεζόν"}</div>
                </div>
                <PlayerBadges badges={badgesOf(p)} size="sm" label className="min-w-0 flex-[2_1_14rem]" />
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : p.id)}
                  className="ml-auto rounded-full border border-white/15 px-3 py-1 text-[13px] text-white/80 hover:border-white/40"
                >
                  {open ? "Κλείσιμο" : "Επεξεργασία"}
                </button>
              </div>

              {open ? (
                <div className="mt-3 space-y-4 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                  <section>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">
                      Αυτόματα (από τα στατιστικά της σεζόν)
                    </h2>
                    <dl className="mt-2 grid grid-cols-[auto_auto_1fr] gap-x-4 gap-y-1 text-sm">
                      {TIER_GROUPS.map((g) => {
                        const value = p.stats?.[g.statIndex] ?? 0;
                        const earned = [...g.tiers].reverse().find((t) => value >= t.min);
                        const next = g.tiers.find((t) => value < t.min);
                        return (
                          <div key={g.key} className="contents">
                            <dt className="text-white/60">{g.label}</dt>
                            <dd className="tabular-nums">{value}</dd>
                            <dd className="text-white/80">
                              {earned ? <span className="font-semibold text-[#F3E3A6]">{earned.label}</span> : "—"}
                              {next ? (
                                <span className="text-white/40">
                                  {" "}
                                  · {next.label} στα {next.min}
                                </span>
                              ) : null}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </section>

                  {[
                    { title: "Ειδικά", list: SPECIAL_BADGES },
                    { title: "Επιπλέον", list: EXTRA_BADGES },
                  ].map(({ title, list }) => (
                    <section key={title}>
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-white/50">{title}</h2>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {list.map((b) => (
                          <Toggle
                            key={b.key}
                            on={manual.includes(b.key)}
                            busy={busy.has(`${p.id}:${b.key}`)}
                            disabled={tableMissing}
                            label={b.label}
                            title={badgeDef(b.key)?.description ?? ""}
                            onClick={() => toggle(p.id, b.key)}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {filtered.length > shown ? (
        <button
          type="button"
          onClick={() => setShown((n) => n + STEP)}
          className="mt-4 rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/80 hover:border-white/40"
        >
          Εμφάνιση περισσότερων ({filtered.length - shown})
        </button>
      ) : null}
    </div>
  );
}
