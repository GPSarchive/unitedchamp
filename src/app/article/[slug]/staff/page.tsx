// /article/[slug] for signed-in visitors: the proxy serves this page at that
// address when the request has a session cookie (lib/staffVariant.ts). Editors
// and admins can preview drafts; anyone else sees exactly the public page.
import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { createSupabaseRSCClient } from '@/app/lib/supabase/supabaseServer';
import { canEditContent } from '@/app/lib/supabase/apiAuth';
import ArticleView from '../ArticleView';
import { articleMetadata, getArticle } from '../data';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = 'force-dynamic';

const getVisibleArticle = cache(async (slug: string) => {
  const article = await getArticle(slug);
  if (!article || article.status === 'published') return article;

  const supabase = await createSupabaseRSCClient();
  const { data: { user } } = await supabase.auth.getUser();
  return canEditContent(user) ? article : null;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const article = await getVisibleArticle((await params).slug);
  return { ...articleMetadata(article), robots: { index: false } };
}

export default async function StaffArticlePage({ params }: PageProps) {
  const article = await getVisibleArticle((await params).slug);
  if (!article) notFound();
  return <ArticleView article={article} />;
}
