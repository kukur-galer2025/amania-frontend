import { Metadata } from 'next';
import BerandaClient from './BerandaClient';

export const metadata: Metadata = {
  title: 'Amania | Webinar Akademik, Kursus Online & Sumber Belajar Profesional',
  description: 'Ikuti webinar untuk dosen dan peneliti, kursus online bersertifikat, materi webinar & tools AI siap pakai, serta artikel karier di Amania.',
  keywords: ['webinar dosen', 'angka kredit dosen', 'kursus online bersertifikat', 'materi webinar', 'tools AI', 'amania', 'e-sertifikat webinar'],
  alternates: { canonical: 'https://amania.id/beranda' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    title: 'Amania — Ruang belajar dosen, mahasiswa & profesional',
    description: 'Webinar akademik, kursus online, e-produk, dan artikel karier dalam satu ruang belajar.',
    url: 'https://amania.id/beranda',
    siteName: 'Amania Indonesia',
    type: 'website',
    images: [{ url: 'https://amania.id/og-beranda.jpg', width: 1200, height: 630, alt: 'Amania' }],
    locale: 'id_ID',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Amania — Webinar, Kursus & Sumber Belajar',
    description: 'Webinar akademik, kursus online, e-produk, dan artikel karier.',
    images: ['https://amania.id/og-beranda.jpg'],
  },
};

export default function BerandaPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Amania',
    description: 'Webinar akademik, kursus online, e-produk, dan artikel karier untuk dosen, mahasiswa, dan profesional.',
    url: 'https://amania.id/beranda',
    publisher: {
      '@type': 'Organization',
      name: 'Amania',
      url: 'https://amania.id',
      logo: { '@type': 'ImageObject', url: 'https://amania.id/logo-amania.webp' },
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BerandaClient />
    </>
  );
}
