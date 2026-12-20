import { Suspense } from 'react';
import { Metadata } from 'next';
import EventsClient from './EventsClient';

export const metadata: Metadata = {
  title: 'Webinar & Event | Amania',
  description: 'Agenda webinar Amania untuk dosen, peneliti, mahasiswa, dan profesional. Ikuti gratis atau pilih Premium untuk e-sertifikat dan rekaman sesi.',
  keywords: ['webinar dosen', 'webinar gratis bersertifikat', 'angka kredit dosen', 'webinar akademik', 'event amania'],
  alternates: { canonical: 'https://amania.id/events' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
  openGraph: {
    title: 'Webinar & Event | Amania',
    description: 'Sesi live bersama narasumber dari kampus, asosiasi profesi, dan industri.',
    url: 'https://amania.id/events',
    type: 'website',
    siteName: 'Amania Indonesia',
    images: [{ url: 'https://amania.id/og-events.jpg', width: 1200, height: 630, alt: 'Webinar & Event Amania' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Webinar & Event | Amania',
    description: 'Sesi live bersama narasumber dari kampus, asosiasi profesi, dan industri.',
    images: ['https://amania.id/og-events.jpg'],
  },
};

export default function EventsPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    url: 'https://amania.id/events',
    name: 'Webinar & Event Amania',
    description: 'Agenda webinar akademik dan profesional dari Amania.',
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Suspense>
        <EventsClient />
      </Suspense>
    </>
  );
}
