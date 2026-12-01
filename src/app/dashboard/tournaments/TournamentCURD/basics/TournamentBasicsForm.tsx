// app/dashboard/tournaments/TournamentCURD/basics/TournamentBasicsForm.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { NewTournamentPayload } from "@/app/lib/types";
import { useTournamentStore } from "@/app/dashboard/tournaments/TournamentCURD/submit/tournamentStore";
import { seasonLabelFromDate } from "@/app/geniki-katataxi/rules";
import { CheckCircle2 as IconOk } from "lucide-react";
import { XCircle as IconFail } from "lucide-react";
import { GiTrophyCup as IconTrophy } from "react-icons/gi";

type T = NewTournamentPayload["tournament"];

export default function TournamentBasicsForm({
  value,
  onChange,
}: {
  value: T;
  onChange: (next: T) => void;
}) {
  // Get store action to mark tournament as dirty (no auto-save)
  const updateTournament = useTournamentStore(s => s.updateTournament);

  // Participating teams for the winner picker: joined from store entities.
  // Falls back gracefully in create mode (empty list until teams are added).
  const tournamentTeams = useTournamentStore((s) => s.entities.tournamentTeams);
  const teamsById = useTournamentStore((s) => s.entities.teamsById);
  const winnerOptions = useMemo(() => {
    const seen = new Set<number>();
    const list: { id: number; name: string }[] = [];
    for (const tt of tournamentTeams) {
      if (seen.has(tt.team_id)) continue;
      seen.add(tt.team_id);
      const team = teamsById[tt.team_id];
      list.push({
        id: tt.team_id,
        name: team?.name ?? `Team #${tt.team_id}`,
      });
    }
    // If the current winner isn't in tournament_teams (edge case), still show it
    // so the admin can see what's saved.
    if (
      value.winner_team_id != null &&
      !seen.has(value.winner_team_id)
    ) {
      const team = teamsById[value.winner_team_id];
      list.push({
        id: value.winner_team_id,
        name: team?.name ?? `Team #${value.winner_team_id}`,
      });
    }
    return list.sort((a, b) => a.name.localeCompare(b.name, "el"));
  }, [tournamentTeams, teamsById, value.winner_team_id]);

  // Season is ASSIGNED, not date-derived (plans/seasonal-data-contract.md):
  // a dropdown of the seasons table, defaulting to the active season for a new
  // tournament. The Sept-30 date rule survives only as the hint under the field.
  type SeasonOption = { label: string; display_label: string; status: "active" | "archived" };
  const [seasonOptions, setSeasonOptions] = useState<SeasonOption[] | null>(null);
  const [activeSeason, setActiveSeason] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/seasons", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((b: { active: string | null; seasons: SeasonOption[] }) => {
        if (cancelled) return;
        setSeasonOptions(b.seasons ?? []);
        setActiveSeason(b.active ?? null);
      })
      .catch(() => {
        if (!cancelled) setSeasonOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // A new tournament defaults to the active season once the list is known.
  useEffect(() => {
    if (!value.season && activeSeason) {
      onChange({ ...value, season: activeSeason });
      updateTournament({ season: activeSeason } as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSeason]);

  // The season the form opened with (edit: the stored one; create: the active
  // default). Changing it is a season MOVE: the server re-snapshots both sides.
  const initialSeason = useRef<string | null>(null);
  useEffect(() => {
    if (initialSeason.current == null && value.season) initialSeason.current = value.season;
  }, [value.season]);
  const seasonNotice = useMemo(() => {
    const chosen = value.season ?? null;
    if (!chosen) return null;
    const initial = initialSeason.current;
    if (initial && chosen !== initial) {
      return `Αλλαγή σεζόν (${initial} → ${chosen}): με την αποθήκευση ξαναγράφονται τα αποθηκευμένα στατιστικά, η κατάταξη και το recap και των δύο σεζόν.`;
    }
    if (activeSeason && chosen !== activeSeason) {
      return `Αρχειοθετημένη σεζόν: με την αποθήκευση ξαναγράφεται το αποθηκευμένο snapshot της ${chosen}.`;
    }
    return null;
  }, [value.season, activeSeason]);

  // Informational only: where the dates would put it under the Sept-30 rule.
  const draftMatches = useTournamentStore((s) => s.draftMatches);
  const suggestedSeason = useMemo(() => {
    const fromStart = seasonLabelFromDate(value.start_date ?? null);
    if (fromStart) return fromStart;
    const earliest = draftMatches.reduce<string | null>((min, m) => {
      const d = (m as { match_date?: string | null }).match_date ?? null;
      if (!d) return min;
      return min == null || d < min ? d : min;
    }, null);
    return seasonLabelFromDate(earliest);
  }, [value.start_date, draftMatches]);

  const editedSlug = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [debugInfo, setDebugState] = useState<{ text: string; tone?: "ok" | "error" } | null>(null);
  const setDebugInfo = (text: string, tone?: "ok" | "error") => setDebugState(text ? { text, tone } : null);

  const dirName =
    (value.slug && value.slug.trim()) ||
    (value.name && value.name.trim()) ||
    "tournament";

  useEffect(() => {
    if (!editedSlug.current && value.name) {
      const slug = value.name
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");
      onChange({ ...value, slug });
    }
  }, [value.name]);

  const DEFAULT_TOURNAMENT_LOGO = "/images/tournament-default.svg";

  useEffect(() => {
    const slug = (value.slug || value.name || "tournament") as string;
    const logo = (value.logo || "") as string;
    const id = Math.random().toString(36).slice(2);
    const ctrl = new AbortController();

    console.groupCollapsed(`[TBForm][preview][${id}] start`);
    console.log("inputs", { slug, logo });
    setDebugInfo(`Loading logo: ${logo || 'none'}`);

    if (!logo) {
      console.log("no logo -> default");
      setLogoPreview(DEFAULT_TOURNAMENT_LOGO);
      setDebugInfo("No logo set");
      console.groupEnd();
      return () => ctrl.abort();
    }

    if (/^https?:\/\//i.test(logo)) {
      console.log("absolute url -> use as-is");
      setLogoPreview(logo);
      setDebugInfo(`Using absolute URL: ${logo}`);
      console.groupEnd();
      return () => ctrl.abort();
    }

    const hasSlash = logo.includes("/");
    const resolvedKey = hasSlash
      ? logo.replace(/^\/+/, "")
      : `leagues/${String(slug).toLowerCase().trim()}/logos/${logo}`;
    const bucket = "GPSarchive's Project";
    const q = new URLSearchParams({ bucket, path: resolvedKey });
    const url = `/api/storage?${q.toString()}`;

    console.log("sign request", { bucket, resolvedKey, url });
    setDebugInfo(`Fetching signed URL for: ${resolvedKey}`);

    fetch(url, { credentials: "include", signal: ctrl.signal })
      .then(async (res) => {
        const text = await res.text().catch(() => "");
        let body: any = null;
        try { body = text ? JSON.parse(text) : null; } catch {}
        console.log("sign response", { status: res.status, body });
        
        if (!res.ok) {
          console.error("❌ Sign request failed", { status: res.status, body });
          setDebugInfo(`Sign failed (${res.status}): ${body?.error || 'unknown'}`, "error");
          setLogoPreview(DEFAULT_TOURNAMENT_LOGO);
          return;
        }
        
        if (!body?.signedUrl) {
          console.error("❌ No signedUrl in response", body);
          setDebugInfo("No signed URL received", "error");
          setLogoPreview(DEFAULT_TOURNAMENT_LOGO);
          return;
        }
        
        console.log("✅ Got signed URL:", body.signedUrl);
        setLogoPreview(body.signedUrl);
        setDebugInfo(`Loaded: ${resolvedKey.split('/').pop()}`, "ok");
      })
      .catch((e) => {
        console.error("❌ sign fetch error", e);
        setDebugInfo(`Fetch error: ${e.message}`, "error");
        setLogoPreview(DEFAULT_TOURNAMENT_LOGO);
      })
      .finally(() => console.groupEnd());

    return () => ctrl.abort();
  }, [value.logo, value.slug, value.name]);

  async function handleFilePick(file: File | null) {
    if (!file) return;
    setUploading(true);
    const trace = Math.random().toString(36).slice(2);
    console.groupCollapsed(`[TBForm][upload][${trace}] start`);
    try {
      console.log("file", { name: file.name, type: file.type, size: file.size });
      console.log("dirName", dirName);

      // Step 1: Get signed upload URL
      const r1 = await fetch("/api/storage/tournaments/image-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          dirName,
          contentType: file.type || "image/jpeg",
          kind: "logos",
        }),
      });
      const a1 = await r1.json().catch(() => null);
      console.log("step1 createSignedUploadUrl", { status: r1.status, a1 });
      if (!r1.ok) throw new Error(a1?.error || "Failed to get signed upload URL");

      const { signedUrl, token, path, bucket } = a1 as any;

      // Step 2: Upload file to storage
      const r2 = await fetch(signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "image/jpeg",
          "x-upsert": "true",
          Authorization: `Bearer ${token}`,
        },
        body: file,
      });
      const t2 = await r2.text().catch(() => "");
      console.log("step2 PUT upload", { status: r2.status, text: t2.slice(0, 200) });
      if (!r2.ok) throw new Error(`Upload failed (${r2.status}): ${t2 || "unknown"}`);

      // Step 3: Save logo path to form state
      const logoPath = `/${path}`;
      console.log("step3 saving logo path to form state", { path, saved: logoPath });
      onChange({ ...value, logo: logoPath });

      // Step 4: Mark tournament as DIRTY (no auto-save, waits for "Save Changes" button)
      console.log("step4 marking tournament as dirty (will save on 'Save Changes')");
      updateTournament({ logo: logoPath } as any); // Sets dirty.tournament = true

      // Step 5: Fetch signed URL for immediate preview
      const encBucket = encodeURIComponent(bucket);
      const encPath = encodeURIComponent(path);
      const r5 = await fetch(`/api/storage?bucket=${encBucket}&path=${encPath}`, {
        credentials: "include",
      });
      const a5 = await r5.json().catch(() => null);
      console.log("step5 sign for immediate preview", { status: r5.status, a5 });
      
      if (r5.ok && a5?.signedUrl) {
        setLogoPreview(a5.signedUrl);
        setDebugInfo(`Uploaded: ${path.split('/').pop()}`, "ok");
        console.log("step5 preview set immediately ✓");
      }

      console.log("✓ Upload complete - logo will save when you click 'Save Changes'");

    } catch (err) {
      console.error("[upload] error", err);
      setDebugInfo(`Upload failed: ${(err as Error).message}`, "error");
      alert((err as Error).message || String(err));
    } finally {
      console.groupEnd();
      setUploading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-white/8 bg-[#0d0f14] p-5 space-y-5 shadow-xl">
      <h2 className="text-lg font-bold text-white tracking-tight">Tournament</h2>
      <div className="h-px bg-gradient-to-r from-indigo-500/30 via-white/5 to-transparent" />

      {/* Logo preview + uploader */}
      <div className="flex items-center gap-3">
        <div className="w-20 h-20 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shadow-inner flex items-center justify-center">
          {logoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoPreview} alt="Logo preview" className="w-full h-full object-cover" />
          ) : (
            <span className="text-xs text-white/50">No logo</span>
          )}
        </div>
        <div className="flex flex-col gap-2 flex-1">
          <div className="flex items-center gap-2">
            <label className="relative inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium border border-zinc-600 text-zinc-200 bg-zinc-800/60 hover:bg-zinc-700 transition-colors cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
                disabled={uploading}
              />
              {uploading ? "Uploading…" : "Upload Logo"}
            </label>
            {value.logo ? (
              <button
                className="text-xs px-2 py-1 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 transition-colors"
                onClick={() => {
                  onChange({ ...value, logo: null });
                  setLogoPreview(DEFAULT_TOURNAMENT_LOGO);
                  setDebugInfo("Logo removed");
                  updateTournament({ logo: null } as any); // Mark dirty
                }}
                type="button"
              >
                Remove
              </button>
            ) : null}
          </div>
          {/* Debug info display */}
          {debugInfo && (
            <div className="flex items-center gap-1 text-xs text-zinc-500 font-mono">
              {debugInfo.tone === "ok" ? <IconOk aria-hidden className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> : debugInfo.tone === "error" ? <IconFail aria-hidden className="h-3.5 w-3.5 shrink-0 text-rose-400" /> : null}
              {debugInfo.text}
            </div>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <input
          className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/60 transition-colors w-full"
          placeholder="Name"
          value={value.name ?? ""}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
        <input
          className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/60 transition-colors w-full"
          placeholder="Slug"
          value={value.slug ?? ""}
          onChange={(e) => {
            editedSlug.current = true;
            onChange({ ...value, slug: e.target.value || null });
          }}
        />
        <div className="w-full">
          <select
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/60 transition-colors w-full"
            value={value.season ?? ""}
            onChange={(e) => onChange({ ...value, season: e.target.value || null })}
            aria-label="Σεζόν"
          >
            <option value="">{seasonOptions === null ? "Φόρτωση σεζόν…" : "— Σεζόν —"}</option>
            {value.season && !(seasonOptions ?? []).some((s) => s.label === value.season) && (
              <option value={value.season}>{value.season}</option>
            )}
            {(seasonOptions ?? []).map((s) => (
              <option key={s.label} value={s.label}>
                {s.display_label} ({s.label}){s.status === "active" ? " · ενεργή" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-zinc-400">
            {suggestedSeason && suggestedSeason !== value.season
              ? `Με βάση την ημερομηνία (όριο 30 Σεπ) θα ανήκε στη ${suggestedSeason}.`
              : "Η σεζόν ορίζεται από τη λίστα (/dashboard/seasons)· τα νέα τουρνουά μπαίνουν στην ενεργή."}
          </p>
          {seasonNotice && (
            <p className="mt-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-200">
              {seasonNotice}
            </p>
          )}
        </div>
        <select
          className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/60 transition-colors w-full"
          value={value.status ?? "scheduled"}
          onChange={(e) => onChange({ ...value, status: e.target.value as any })}
        >
          {["scheduled", "running", "completed", "archived"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/60 transition-colors w-full"
          value={value.format ?? "league"}
          onChange={(e) => onChange({ ...value, format: e.target.value as any })}
        >
          {["league", "groups", "knockout", "mixed"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-500/60 transition-colors w-full"
          placeholder='Logo URL (http… or "/leagues/…/file.jpg")'
          value={value.logo ?? ""}
          onChange={(e) => {
            onChange({ ...value, logo: e.target.value || null });
            updateTournament({ logo: e.target.value || null } as any);
          }}
        />
      </div>

      {/* Winner picker — sets tournaments.winner_team_id */}
      <div className="pt-2 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300/90">
            <IconTrophy aria-hidden className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />Πρωταθλητής
          </label>
          {value.winner_team_id != null && (
            <button
              type="button"
              onClick={() => {
                onChange({ ...value, winner_team_id: null });
                updateTournament({ winner_team_id: null } as any);
              }}
              className="text-[11px] px-2 py-0.5 rounded-md border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 transition-colors"
            >
              Καθαρισμός
            </button>
          )}
        </div>
        <select
          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400/60 transition-colors disabled:opacity-50"
          value={value.winner_team_id ?? ""}
          disabled={winnerOptions.length === 0}
          onChange={(e) => {
            const v = e.target.value;
            const next = v === "" ? null : Number(v);
            onChange({ ...value, winner_team_id: next });
            updateTournament({ winner_team_id: next } as any);
          }}
        >
          <option value="">— Κανένας (δεν έχει οριστεί) —</option>
          {winnerOptions.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-zinc-500">
          {winnerOptions.length === 0
            ? "Προσθέστε πρώτα ομάδες στο τουρνουά για να επιλέξετε πρωταθλητή."
            : "Η επιλογή αποθηκεύεται με το «Save Changes» μαζί με τα υπόλοιπα πεδία."}
        </p>
      </div>
    </div>
  );
}