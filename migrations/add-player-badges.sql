-- ============================================================================
-- add-player-badges.sql — hand-given player badges («Χαρακτηριστικά»)
--
-- Players show badges on their profile. Two kinds are earned automatically
-- from the season's numbers and are NOT stored (see
-- src/app/lib/badges/catalog.ts). The rest are given by staff on
-- /dashboard/xaraktiristika and live here:
--   special: Hellas International, Club International, Champion Legacy,
--            Master Legacy
--   extra:   The Leader, The Engine, Game Changer, Messing, Machine Gun, Ibrah,
--            Man of Steel, Artista, Bull, The Vision
--
-- One row = one player holds one badge in one season. Badges are for the
-- season they were given in only: the app reads the active season's rows, so
-- nothing carries over when the season flips (old rows stay as history).
--
-- `badge` is free text checked by the app against its catalog, so adding a
-- badge needs no migration.
--
-- RLS: admins only, for reads and writes; no anon policy at all. The app
-- writes through the service role after checking the admin role itself, and
-- public pages read server-side with the service role.
--
-- Run once in the Supabase SQL editor. Idempotent: safe to re-run.
-- Order: independent of the other pending migrations. If add-audit-log.sql
-- has been run, step 4 attaches the audit trigger; if not, step 4 is a no-op.
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1) Table. `id` is the PK (audit_row_change() keys audit rows by `id`);
--    (player_id, season_label, badge) is UNIQUE so the app can upsert on it.
--    Deleting a player deletes their badges.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.player_badges (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  player_id        integer NOT NULL REFERENCES public.player(id) ON DELETE CASCADE,
  season_label     text NOT NULL REFERENCES public.seasons(label),
  badge            text NOT NULL CHECK (badge ~ '^[a-z0-9_-]{1,40}$'),
  created_at       timestamptz NOT NULL DEFAULT now(),
  created_by_email text,
  CONSTRAINT player_badges_player_season_badge_key UNIQUE (player_id, season_label, badge)
);

COMMENT ON TABLE public.player_badges IS
  'Hand-given player badges, one row per player per badge per season. Automatic (stat-tier) badges are computed, not stored. Admin-only (RLS). Managed on /dashboard/xaraktiristika.';
COMMENT ON COLUMN public.player_badges.badge IS
  'Badge key from src/app/lib/badges/catalog.ts (SPECIAL_BADGES / EXTRA_BADGES), e.g. ''the-leader''.';
COMMENT ON COLUMN public.player_badges.season_label IS
  'Season the badge was given for; only the active season''s rows are shown.';

-- Public pages and the dashboard read one season at a time.
CREATE INDEX IF NOT EXISTS idx_player_badges_season
  ON public.player_badges (season_label);

-- ---------------------------------------------------------------------------
-- 2) created_* frozen after insert (rows are only inserted or deleted, but a
--    stray UPDATE must not rewrite who gave the badge).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.player_badges_freeze()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.created_at := OLD.created_at;
  NEW.created_by_email := OLD.created_by_email;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS player_badges_freeze ON public.player_badges;
CREATE TRIGGER player_badges_freeze
  BEFORE UPDATE ON public.player_badges
  FOR EACH ROW EXECUTE FUNCTION public.player_badges_freeze();

-- ---------------------------------------------------------------------------
-- 3) RLS: admins only. No anon policy, so the public key can neither read
--    nor write. Same admin test as player_card_skins.
-- ---------------------------------------------------------------------------
ALTER TABLE public.player_badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS player_badges_admin_select ON public.player_badges;
DROP POLICY IF EXISTS player_badges_admin_insert ON public.player_badges;
DROP POLICY IF EXISTS player_badges_admin_update ON public.player_badges;
DROP POLICY IF EXISTS player_badges_admin_delete ON public.player_badges;

CREATE POLICY player_badges_admin_select ON public.player_badges
  FOR SELECT TO authenticated
  USING (coalesce((auth.jwt() -> 'app_metadata' -> 'roles') ? 'admin', false));
CREATE POLICY player_badges_admin_insert ON public.player_badges
  FOR INSERT TO authenticated
  WITH CHECK (coalesce((auth.jwt() -> 'app_metadata' -> 'roles') ? 'admin', false));
CREATE POLICY player_badges_admin_update ON public.player_badges
  FOR UPDATE TO authenticated
  USING (coalesce((auth.jwt() -> 'app_metadata' -> 'roles') ? 'admin', false))
  WITH CHECK (coalesce((auth.jwt() -> 'app_metadata' -> 'roles') ? 'admin', false));
CREATE POLICY player_badges_admin_delete ON public.player_badges
  FOR DELETE TO authenticated
  USING (coalesce((auth.jwt() -> 'app_metadata' -> 'roles') ? 'admin', false));

-- ---------------------------------------------------------------------------
-- 4) Audit trail — only if add-audit-log.sql has been applied.
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regprocedure('public.audit_row_change()') IS NULL THEN
    RAISE NOTICE 'audit: public.audit_row_change() not found — trigger not attached (run add-audit-log.sql, then re-run this file)';
    RETURN;
  END IF;
  DROP TRIGGER IF EXISTS audit_row_change ON public.player_badges;
  CREATE TRIGGER audit_row_change
    AFTER INSERT OR UPDATE OR DELETE ON public.player_badges
    FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
END $$;

COMMIT;

-- =====================================================
-- VERIFICATION QUERIES (run after the migration)
-- =====================================================

-- Columns
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'player_badges'
ORDER BY ordinal_position;

-- RLS on + the four admin policies (expect rowsecurity = true, 4 policies)
SELECT relname, relrowsecurity FROM pg_class WHERE oid = 'public.player_badges'::regclass;
SELECT policyname, cmd, roles FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'player_badges'
ORDER BY policyname;

-- Triggers (expect player_badges_freeze, plus audit_row_change if the audit log is installed)
SELECT tgname FROM pg_trigger
WHERE tgrelid = 'public.player_badges'::regclass AND NOT tgisinternal;
