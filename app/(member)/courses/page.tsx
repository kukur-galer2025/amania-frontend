import { Metadata } from 'next';
import CoursesClient from './CoursesClient';

export const metadata: Metadata = {
  title: 'Kursus Online | Amania',
  description: 'Kursus online Amania: video terstruktur per bab, kuis, dan sertifikat penyelesaian. Belajar teknologi, bisnis, dan pengembangan diri sesuai ritme Anda.',
  alternates: { canonical: 'https://amania.id/courses' },
  openGraph: {
    title: 'Kursus Online | Amania',
    description: 'Video terstruktur, kuis, dan sertifikat penyelesaian dari Amania.',
    url: 'https://amania.id/courses',
    type: 'website',
    siteName: 'Amania Indonesia',
  },
};

export default function CoursesPage() {
  return <CoursesClient />;
}
