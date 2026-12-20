import { Metadata } from 'next';
import { Suspense } from 'react';
import EventDetailClient from './EventDetailClient';

type Props = { params: Promise<{ slug: string }> };

const plain = (html?: string) => (html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug = '' } = await params;
  let title = slug.replace(/-[0-9a-f]{10,}$/i, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  let description = `Ikuti ${title} di Amania — webinar bersama praktisi dan akademisi, tersedia e-sertifikat.`;
  let image: string | null = null;

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';
    const storageUrl = process.env.NEXT_PUBLIC_STORAGE_URL || 'http://127.0.0.1:8000/storage';
    const res = await fetch(`${apiUrl}/events/${slug}`, { next: { revalidate: 60 } });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        title = json.data.title || title;
        const desc = plain(json.data.description);
        if (desc) description = desc.slice(0, 158);
        if (json.data.image) image = `${storageUrl}/${json.data.image}`;
      }
    }
  } catch {
    // API tidak terjangkau saat build/render: pakai judul dari slug.
  }

  const images = image ? [image] : ['https://amania.id/og-event.jpg'];
  return {
    title: `${title} | Webinar Amania`,
    description,
    alternates: { canonical: `https://amania.id/events/${slug}` },
    openGraph: { title, description, url: `https://amania.id/events/${slug}`, type: 'website', siteName: 'Amania Indonesia', images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params;
  return (
    <Suspense>
      <EventDetailClient slug={slug} />
    </Suspense>
  );
}
