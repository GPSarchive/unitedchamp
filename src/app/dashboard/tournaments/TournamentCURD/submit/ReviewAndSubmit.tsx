"use client";

import { useTransition, useState } from "react";
import type { NewTournamentPayload } from "@/app/lib/types";
import type { TeamDraft, DraftMatch } from "../TournamentWizard";
import { createTournamentAction } from "../actions";
import { useTournamentStore } from "../submit/tournamentStore";
import { loadTournamentIntoStore } from "./loadSnapshotClient";
import { AlertTriangle as IconWarn } from "lucide-react";

/* ----------------------------------------------------------------
   Helpers: kinds + names (unchanged)
----------------------------------------------------------------- */
type StageKind = "league" | "groups" | "knockout";
const kindOf = (s: NewTournamentPayload["stages"][number]): StageKind =>
  ((s as any)?.kind ?? "league") as StageKind;
const nameOf = (payload: NewTournamentPayload, i: number) =>
  payload.stages[i]?.name ?? `#${i + 1}`;

/* ----------------------------------------------------------------
   Coercion helper (unchanged)
----------------------------------------------------------------- */
const asIdx = (v: any): number | undefined => {
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/* ----------------------------------------------------------------
   Canonicalize refs by ID → index (unchanged)
----------------------------------------------------------------- */
function canonicalizeStageRefsById(
  payload: NewTournamentPayload
): { canon: NewTournamentPayload; warnings: string[] } {
  const idToIdx = new Map<number, number>();
  const warnings: string[] = [];

  payload.stages.forEach((s, i) => {
    const sid = (s as any)?.id;
    if (typeof sid === "number") idToIdx.set(sid, i);
  });

  const clone: NewTournamentPayload = JSON.parse(JSON.stringify(payload));

  clone.stages.forEach((s, i) => {
    const cfg = ((s as any).config ?? {}) as any;

    if (cfg.from_stage_id != null) {
      if (idToIdx.has(cfg.from_stage_id)) {
        cfg.from_stage_idx = idToIdx.get(cfg.from_stage_id);
      } else {
        warnings.push(
          `Stage “${nameOf(payload, i)}” ( #${i + 1} ): from_stage_id=${cfg.from_stage_id} not found (link cleared).`
        );
        delete cfg.from_stage_idx;
      }
    }

    if (cfg.from_knockout_stage_id != null) {
      if (idToIdx.has(cfg.from_knockout_stage_id)) {
        cfg.from_knockout_stage_idx = idToIdx.get(cfg.from_knockout_stage_id);
      } else {
        warnings.push(
          `Stage “${nameOf(payload, i)}” ( #${i + 1} ): from_knockout_stage_id=${cfg.from_knockout_stage_id} not found (link cleared).`
        );
        delete cfg.from_knockout_stage_idx;
      }
    }

    (s as any).config = cfg;
  });

  return { canon: clone, warnings };
}

/* ----------------------------------------------------------------
   Validate 1 (unchanged)
----------------------------------------------------------------- */
function validateStageOrderingAndRefs(payload: NewTournamentPayload): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  payload.stages.forEach((stage, i) => {
    const cfg = ((stage as any).config ?? {}) as any;

    // KO <- (League|Groups)
    {
      const src = asIdx(cfg.from_stage_idx);
      if (kindOf(stage) === "knockout" && src !== undefined) {
        if (src < 0 || src >= payload.stages.length) {
          errors.push(`Stage “${nameOf(payload, i)}” ( #${i + 1} ): from_stage_idx=${src} is out of range.`);
        } else {
          if (src >= i) {
            errors.push(
              `Stage “${nameOf(payload, i)}” ( #${i + 1} ) references a future stage “${nameOf(
                payload,
                src
              )}” ( #${src + 1} ). KO can only source from earlier stages.`
            );
          }
          const k = kindOf(payload.stages[src]);
          if (!(k === "league" || k === "groups")) {
            errors.push(
              `Stage “${nameOf(payload, i)}” ( #${i + 1} ): KO must source from a League or Groups stage; got “${k}” at “${nameOf(
                payload,
                src
              )}” ( #${src + 1} ).`
            );
          }
          if (src === i) {
            errors.push(`Stage “${nameOf(payload, i)}” ( #${i + 1} ) references itself (from_stage_idx=${src}).`);
          }
        }
      }
    }

    // Groups <- KO
    {
      const src = asIdx(cfg.from_knockout_stage_idx);
      if (kindOf(stage) === "groups" && src !== undefined) {
        if (src < 0 || src >= payload.stages.length) {
          errors.push(
            `Stage “${nameOf(payload, i)}” ( #${i + 1} ): from_knockout_stage_idx=${src} is out of range.`
          );
        } else {
          if (src >= i) {
            errors.push(
              `Stage “${nameOf(payload, i)}” ( #${i + 1} ) references a future stage “${nameOf(
                payload,
                src
              )}” ( #${src + 1} ). Groups can only intake from an earlier KO.`
            );
          }
          const k = kindOf(payload.stages[src]);
          if (k !== "knockout") {
            errors.push(
              `Stage “${nameOf(payload, i)}” ( #${i + 1} ): groups intake must source from a Knockout stage; got “${k}” at “${nameOf(
                payload,
                src
              )}” ( #${src + 1} ).`
            );
          }
          if (src === i) {
            errors.push(
              `Stage “${nameOf(payload, i)}” ( #${i + 1} ) references itself (from_knockout_stage_idx=${src}).`
            );
          }
        }
      }
    }
  });

  return { errors, warnings };
}

/* ----------------------------------------------------------------
   Validate 2 (unchanged)
----------------------------------------------------------------- */
function validateStagesGraph(payload: NewTournamentPayload): { errors: string[] } {
  const N = payload.stages.length;
  const adj: number[][] = Array.from({ length: N }, () => []);
  const errors: string[] = [];

  payload.stages.forEach((stage, i) => {
    const cfg = ((stage as any).config ?? {}) as any;

    {
      const src = asIdx(cfg.from_stage_idx);
      if (kindOf(stage) === "knockout" && src !== undefined && src >= 0 && src < N) {
        adj[src].push(i);
      }
    }

    {
      const src = asIdx(cfg.from_knockout_stage_idx);
      if (kindOf(stage) === "groups" && src !== undefined && src >= 0 && src < N) {
        adj[src].push(i);
      }
    }
  });

  const VISITING = 1;
  const DONE = 2;
  const state = new Array<number>(N).fill(0);
  const stack: number[] = [];

  const dfs = (u: number): boolean => {
    state[u] = VISITING;
    stack.push(u);
    for (const v of adj[u]) {
      if (state[v] === 0) {
        if (dfs(v)) return true;
      } else if (state[v] === VISITING) {
        const j = stack.indexOf(v);
        const cyc = stack.slice(j).concat(v);
        const label = cyc.map((idx) => `“${nameOf(payload, idx)}” ( #${idx + 1} )`).join(" → ");
        errors.push(`Circular dependency detected: ${label}`);
        return true;
      }
    }
    stack.pop();
    state[u] = DONE;
    return false;
  };

  for (let i = 0; i < N; i++) {
    if (state[i] === 0) {
      if (dfs(i)) break;
    }
  }

  return { errors };
}

/* ----------------------------------------------------------------
   Stable selectors (fixes Next/Zustand getServerSnapshot warning)
----------------------------------------------------------------- */
const selectBusy = (s: any) => s.busy as boolean;
const selectSaveAll = (s: any) =>
  s.saveAll as () => Promise<
    { unsavedMatchUids: string[]; skippedDuplicateMatches?: Array<{ key: string }> } | void
  >;
const selectSeedFromWizard = (s: any) =>
  s.seedFromWizard as
    | ((payload: NewTournamentPayload, teams: TeamDraft[], draftMatches: DraftMatch[]) => void)
    | undefined;
    const selectAnyDirty = (s: any) => {
      const d: {
        tournament?: boolean;
        stages?: boolean;
        groups?: boolean;
        tournamentTeams?: boolean;
        intakeMappings?: boolean;
        matches?: Set<any>;
        stageSlots?: Set<any>;
        deletedMatchIds?: Set<number>;
        deletedGroupIds?: Set<number>;
        deletedStageIds?: Set<number>;
      } = s.dirty ?? {};
    
      return Boolean(
        d.tournament ||
          d.stages ||
          d.groups ||
          d.tournamentTeams ||
          d.intakeMappings ||
          d.matches?.size ||
          d.stageSlots?.size ||
          d.deletedMatchIds?.size ||
          d.deletedGroupIds?.size ||
          d.deletedStageIds?.size
      );
    };
    

/* ----------------------------------------------------------------
   Component
----------------------------------------------------------------- */

type CreateTournamentOk1 = { ok: true; id: number };
type CreateTournamentOk2 = { ok: true; tournamentId: number };
type CreateTournamentOk3 = { ok: true; tournament: { id: number } };
type CreateTournamentErr = { ok: false; error?: any };
type CreateTournamentResult = CreateTournamentOk1 | CreateTournamentOk2 | CreateTournamentOk3 | CreateTournamentErr;

export default function ReviewAndSubmit({
  mode = "create",
  meta,
  payload,
  teams,
  draftMatches,
  onBack,
}: {
  mode?: "create" | "edit";
  meta?: { id: number; slug: string | null; updated_at: string; created_at: string };
  payload: NewTournamentPayload;
  teams: TeamDraft[];
  draftMatches: DraftMatch[];
  onBack: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [warningsUi, setWarningsUi] = useState<string[]>([]);

  // ✅ use stable, module-scoped selectors
  const busy = useTournamentStore(selectBusy);
  const saveAll = useTournamentStore(selectSaveAll);
  const seedFromWizard = useTournamentStore(selectSeedFromWizard);
  const anyDirty = useTournamentStore(selectAnyDirty);

  const submit = () => {
    setError(null);
    setWarningsUi([]);

    // Skip no-op saves in edit mode
    if (mode === "edit" && !anyDirty) return;

    // 1) Canonicalize id→idx + validations
    const { canon, warnings } = canonicalizeStageRefsById(payload);
    const orderCheck = validateStageOrderingAndRefs(canon);
    const graphCheck = validateStagesGraph(canon);

    const allErrors = [...orderCheck.errors, ...graphCheck.errors];
    const allWarnings = [...warnings, ...orderCheck.warnings];

    if (allWarnings.length) setWarningsUi(allWarnings);
    if (allErrors.length) {
      setError(allErrors.join("\n"));
      return;
    }

    start(async () => {
      try {
        if (mode === "create") {
          // 1) Create just to get a tournament id
          const raw = (await createTournamentAction(
            (() => {
              const fd = new FormData();
              fd.set("payload", JSON.stringify(canon));
              fd.set("teams", JSON.stringify(teams ?? []));
              fd.set("draftMatches", JSON.stringify(draftMatches ?? []));
              return fd;
            })()
          )) as unknown as CreateTournamentResult;

          if (!raw || (raw as any).ok === false) {
            setError(
              raw && "error" in (raw as any)
                ? (raw as any).error || "Failed to create tournament."
                : "Failed to create tournament."
            );
            return;
          }

          // Safely extract the new ID from any of the accepted shapes
          const newId =
            "id" in (raw as any) && typeof (raw as any).id === "number"
              ? (raw as any).id
              : "tournamentId" in (raw as any) && typeof (raw as any).tournamentId === "number"
              ? (raw as any).tournamentId
              : "tournament" in (raw as any) &&
                (raw as any).tournament &&
                typeof (raw as any).tournament.id === "number"
              ? (raw as any).tournament.id
              : undefined;

          if (typeof newId !== "number") {
            setError("Create returned no ID. Please ensure createTournamentAction returns { ok:true, id:number }.");
            return;
          }

          // 2) Hydrate the store from DB (so stage/group IDs are real)
          await loadTournamentIntoStore(newId);

          // 3) NOW seed wizard state into the store (marking things dirty)
          seedFromWizard?.(canon, teams, draftMatches);

          // 4) Persist via /save-all. Unsaved/skipped rows are EXPECTED in
          //    create mode: createTournamentAction already inserted every
          //    fixture, so this re-send dedupes against them and the
          //    rehydrate below adopts the real DB rows.
          await saveAll();

          // 5) Rehydrate after success
          await loadTournamentIntoStore(newId);
          return;
        }

        // =============== EDIT MODE ===============
        // Simplified: Directly call saveAll without load/seed/retry
        const result = await saveAll();

        if (result?.unsavedMatchUids?.length) {
          // The server skipped these as duplicates of existing fixtures; they
          // are still dirty in the store. Do NOT rehydrate — that would wipe
          // them from the editor and silently lose the admin's rows.
          const keys = (result.skippedDuplicateMatches ?? [])
            .map((s) => s.key)
            .join(", ");
          setError(
            `${result.unsavedMatchUids.length} αγώνας/ες δεν αποθηκεύτηκαν — ο server τους απέρριψε ως διπλότυπα υπαρχόντων αγώνων` +
              (keys ? ` (${keys})` : "") +
              `. Αλλάξτε αγωνιστική/ομάδες ή διαγράψτε το διπλότυπο και αποθηκεύστε ξανά.`
          );
          return;
        }

        // Refresh from DB after save
        if (meta?.id) await loadTournamentIntoStore(meta.id);

        return;
      } catch (e: any) {
        setError(e?.message || "Unexpected error");
      }
    });
  };

  return (
    <div className="rounded-2xl border border-white/8 bg-[#0d0f14] p-5 space-y-5 shadow-xl">
      <h3 className="text-lg font-bold text-white tracking-tight">Review</h3>
      <div className="h-px bg-gradient-to-r from-indigo-500/30 via-white/5 to-transparent" />
      <div className="space-y-1 text-sm text-zinc-300">
        <div className="flex gap-2"><span className="text-zinc-500 w-24">Name:</span><span className="text-white font-medium">{payload.tournament.name}</span></div>
        <div className="flex gap-2"><span className="text-zinc-500 w-24">Format:</span><span className="text-white font-medium">{payload.tournament.format}</span></div>
        <div className="flex gap-2"><span className="text-zinc-500 w-24">Stages:</span><span className="text-white font-medium">{payload.stages.length}</span></div>
        <div className="flex gap-2"><span className="text-zinc-500 w-24">Teams:</span><span className="text-white font-medium">{teams.length}</span></div>
        <div className="flex gap-2"><span className="text-zinc-500 w-24">Matches:</span><span className="text-white font-medium">{draftMatches.length}</span></div>
      </div>

      {warningsUi.length > 0 && (
        <pre className="whitespace-pre-wrap text-amber-300 text-sm bg-amber-500/10 border border-amber-400/20 rounded-lg p-3">
          <IconWarn aria-hidden className="mr-1 inline h-4 w-4 align-[-2px]" />Warnings:
          {"\n"}
          {warningsUi.join("\n")}
        </pre>
      )}

      {error && (
        <pre className="whitespace-pre-wrap text-rose-300 text-sm bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
          <IconWarn aria-hidden className="mr-1 inline h-4 w-4 align-[-2px]" />{error}
        </pre>
      )}

      <div className="flex gap-2">
        <button
          onClick={onBack}
          className="px-3 py-1.5 rounded-lg text-sm font-medium border border-zinc-700 text-zinc-200 hover:bg-zinc-800 hover:border-zinc-500 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
        >
          Back
        </button>

        <button
          onClick={submit}
          disabled={pending || busy}
          aria-busy={pending || busy}
          className="px-5 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500 disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
          title={!anyDirty && mode === "edit" ? "No changes to save" : undefined}
        >
          {pending || busy
            ? mode === "edit"
              ? "Saving…"
              : "Creating…"
            : mode === "edit"
            ? "Save Changes"
            : "Create & Save All"}
        </button>
      </div>
    </div>
  );
}