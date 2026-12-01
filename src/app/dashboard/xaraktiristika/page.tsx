// app/dashboard/xaraktiristika/page.tsx — «Χαρακτηριστικά»: player badges of
// the active season. The automatic tiers (goals, assists, MVP, goalkeeper,
// appearances) are shown as they stand; the special and extra badges are
// given here by hand.
// Admin-only: the dashboard layout lets editors in, the proxy keeps them out
// of this section (it is not in EDITOR_DASHBOARD_SECTIONS), and the server
// action re-checks the role.

import { loadBadgesDashboard } from "./data";
import BadgesClient from "./BadgesClient";

export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadBadgesDashboard();
  return <BadgesClient {...data} />;
}
