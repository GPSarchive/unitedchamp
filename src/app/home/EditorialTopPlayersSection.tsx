// Server component: the home page's top players, read from the ACTIVE
// season's pre-computed player_season_stats rows (topPlayersData.ts) and shown
// on the broadcast stage (TopPlayersStage.tsx) with the new player cards.
// The cards open the player profile over the home page (the page is wrapped
// in a ProfileHost), so the links point at `/?player=ID`.

import { loadTopPlayersBoard } from "./topPlayersData";
import TopPlayersStage from "./TopPlayersStage";

export default async function EditorialTopPlayersSection() {
  const { boards } = await loadTopPlayersBoard();
  return <TopPlayersStage boards={boards} profileBase="/" />;
}
