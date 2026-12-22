// Published articles. ISR, the same page for every visitor: do not read
// cookies, headers or searchParams here. Anyone signed in is served
// ./staff/page.tsx at this same address (lib/staffVariant.ts), where editors
// can also preview drafts. Edits drop the cached pages through
// revalidateArticleSurfaces() (lib/revalidatePublicPages.ts).
import { notFound } from 'next/navigation';
import ArticleView from './ArticleView';
import { articleMetadata, getArticle } from './data';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 300;

// Without it a dynamic segment is rendered on every request, `revalidate` or not.
export function generateStaticParams() {
  return [];
}

/** Drafts do not exist for the public. */
async function getPublishedArticle(slug: string) {
  const article = await getArticle(slug);
  return article?.status === 'published' ? article : null;
}

export async function generateMetadata({ params }: PageProps) {
  return articleMetadata(await getPublishedArticle((await params).slug));
}

export default async function ArticlePage({ params }: PageProps) {
  const article = await getPublishedArticle((await params).slug);
  if (!article) notFound();
  return <ArticleView article={article} />;
}
