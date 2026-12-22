// Reads for /article/[slug]: the cached public page (page.tsx) and the
// per-request one for signed-in visitors (staff/page.tsx).
//
// Articles are read with the service role: the anon key has no table access
// (migrations/lock-anon-reads.sql), so the "published only" rule is enforced
// by the two pages. Keep their status checks.
//
// Errors throw: the public page is cached, and a failed read must not be
// stored as "no such article" (the last good page stays up instead).
import 'server-only';
import { cache } from 'react';
import { supabaseAdmin } from '@/app/lib/supabase/supabaseAdmin';

/** The article in any status, or null. Shared by the page and its metadata. */
export const getArticle = cache(async (slug: string) => {
  const { data, error } = await supabaseAdmin
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw new Error(`Failed reading article ${slug}: ${error.message}`);
  return data;
});

export type Article = NonNullable<Awaited<ReturnType<typeof getArticle>>>;

export function articleMetadata(article: Article | null) {
  if (!article) return { title: 'Article Not Found' };
  return {
    title: article.title,
    description: article.excerpt || `Read ${article.title}`,
  };
}

// First image anywhere in a TipTap doc (the same idea as /articles' cards).
function firstImage(node: any): string | null {
  if (!node || typeof node !== 'object') return null;
  if (node.type === 'image' && typeof node.attrs?.src === 'string') return node.attrs.src;
  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      const src = firstImage(child);
      if (src) return src;
    }
  }
  return null;
}

// The articles table has no `featured_image` column (selecting it made this
// query fail, so «Πρόσφατα Άρθρα» never rendered). Each card takes the first
// image in its article body, like the /articles cards.
export async function getRelatedArticles(currentArticleDate: string, limit = 3) {
  const { data, error } = await supabaseAdmin
    .from('articles')
    .select('id, title, slug, excerpt, content, published_at')
    .eq('status', 'published')
    .lt('published_at', currentArticleDate)
    .order('published_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching related articles:', error);
    return [];
  }
  return (data || []).map(({ content, ...a }) => ({ ...a, featured_image: firstImage(content) }));
}

export async function getAdjacentArticles(currentArticleDate: string) {
  const [{ data: previousArticle }, { data: nextArticle }] = await Promise.all([
    supabaseAdmin
      .from('articles')
      .select('slug, title')
      .eq('status', 'published')
      .lt('published_at', currentArticleDate)
      .order('published_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabaseAdmin
      .from('articles')
      .select('slug, title')
      .eq('status', 'published')
      .gt('published_at', currentArticleDate)
      .order('published_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);
  return { previousArticle, nextArticle };
}
