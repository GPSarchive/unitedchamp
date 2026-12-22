/**
 * Public detail pages that look different to signed-in staff.
 *
 * /matches/[id] (staff get the match tools) and /article/[slug] (staff can
 * preview drafts) are ISR-cached, so they cannot read the session. Each has a
 * per-request twin at <path>/staff that does. The proxy rewrites a request to
 * the twin when it carries a Supabase session cookie; the address bar does not
 * change.
 *
 * The cookie only picks which page renders. It grants nothing: the twin checks
 * the user's role itself and shows anyone else the public page.
 */
const STAFF_VARIANT_RE = /^\/(?:matches|article)\/[^/]+$/;

/** @supabase/ssr's session cookie, whole or split in chunks (….0, ….1). */
const SESSION_COOKIE_RE = /^sb-.+-auth-token(?:\.\d+)?$/;

/** The path to rewrite to, or null to serve the public (cached) page. */
export function staffVariantPath(pathname: string, cookieNames: string[]): string | null {
  const path = pathname.replace(/\/$/, "");
  if (!STAFF_VARIANT_RE.test(path)) return null;
  return cookieNames.some((name) => SESSION_COOKIE_RE.test(name)) ? `${path}/staff` : null;
}
