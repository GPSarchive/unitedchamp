// «Άρθρα & Ανακοινώσεις». ISR: the window also lets announcements appear and
// expire on time (start_at / end_at); edits drop the page at once
// (lib/revalidatePublicPages.ts).
import ArticlesListClient from "./ArticlesListClient";
import { loadNews } from "./loadNews";

export const revalidate = 60;

export const metadata = {
  title: "Άρθρα & Ανακοινώσεις",
};

export default async function ArticlesPage() {
  return <ArticlesListClient items={await loadNews()} />;
}
