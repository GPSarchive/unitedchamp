// The /articles list: published articles and the announcements showing now, as
// one list, pinned first and then newest first.
//
// Read with the service role: the anon key has no table access
// (migrations/lock-anon-reads.sql), so the status = 'published' filters below
// are what keep drafts private.
import "server-only";
import { supabaseAdmin } from "@/app/lib/supabase/supabaseAdmin";

export type NewsItem = {
  id: string;
  type: "article" | "announcement";
  title: string;
  excerpt: string;
  date: string;
  link: string;
  image?: string;
  pinned?: boolean;
};

const MAX_ANNOUNCEMENTS = 50;
const EXCERPT_LENGTH = 200;

/** The first image in a TipTap document, down to one level of nesting. */
function firstImage(content: any): string | undefined {
  const nodes: any[] = Array.isArray(content?.content) ? content.content : [];
  for (const node of nodes) {
    for (const candidate of [node, ...(Array.isArray(node?.content) ? node.content : [])]) {
      if (candidate?.type === "image" && candidate.attrs?.src) return candidate.attrs.src;
    }
  }
  return undefined;
}

/** Throws when a read fails: the page is cached, so the last good list stays up. */
export async function loadNews(): Promise<NewsItem[]> {
  const now = new Date().toISOString();
  const [articles, announcements] = await Promise.all([
    supabaseAdmin
      .from("articles")
      .select("id, title, slug, content, excerpt, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false }),
    supabaseAdmin
      .from("announcements")
      .select("id, title, body, start_at, created_at, pinned")
      .eq("status", "published")
      .or(`start_at.is.null,start_at.lte.${now}`)
      .or(`end_at.is.null,end_at.gte.${now}`)
      .order("pinned", { ascending: false })
      .order("priority", { ascending: false })
      .order("start_at", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(MAX_ANNOUNCEMENTS),
  ]);
  if (articles.error) throw new Error(`Failed reading articles: ${articles.error.message}`);
  if (announcements.error) throw new Error(`Failed reading announcements: ${announcements.error.message}`);

  const items: NewsItem[] = [
    ...articles.data.map((a) => ({
      id: `article-${a.id}`,
      type: "article" as const,
      title: a.title,
      excerpt: a.excerpt || "",
      date: a.published_at,
      link: `/article/${a.slug}`,
      image: firstImage(a.content),
    })),
    ...announcements.data.map((a) => {
      const body: string = a.body ?? "";
      return {
        id: `announcement-${a.id}`,
        type: "announcement" as const,
        title: a.title,
        excerpt: body.length > EXCERPT_LENGTH ? `${body.slice(0, EXCERPT_LENGTH)}...` : body,
        date: a.start_at || a.created_at,
        link: `/announcement/${a.id}`,
        pinned: !!a.pinned,
      };
    }),
  ];

  return items.sort(
    (a, b) =>
      Number(!!b.pinned) - Number(!!a.pinned) || new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}
