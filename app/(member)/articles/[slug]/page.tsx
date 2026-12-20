import { Metadata } from 'next';
import { Suspense } from 'react';
import ReadArticleClient from './ReadArticleClient';

type Props = { params: Promise<{ slug: string }> };

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
const STORAGE_URL = process.env.NEXT_PUBLIC_STORAGE_URL || 'http://127.0.0.1:8000/storage';

const plain = (html = '') => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function getArticle(slug: string) {
  try {
    const res = await fetch(`${API_URL}/articles/${slug}`, { next: { revalidate: 300 } });
    const json = await res.json();
    return json?.success ? json.data : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug = '' } = await params;
  const article = await getArticle(slug);
  const title = article?.title || slug.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  const description = article?.content ? `${plain(article.content).slice(0, 157)}…` : 'Artikel wawasan teknologi, karier, dan dunia akademik dari Amania.';
  const image = article?.image ? `${STORAGE_URL}/${article.image}` : undefined;
  return {
    title: `${title} | Artikel Amania`,
    description,
    alternates: { canonical: `https://amania.id/articles/${slug}` },
    openGraph: { title, description, type: 'article', ...(image && { images: [{ url: image }] }) },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description },
    robots: { index: true, follow: true },
  };
}

export default function ReadArticlePage() {
  return (
    <Suspense fallback={null}>
      <ReadArticleClient />
    </Suspense>
  );
}
