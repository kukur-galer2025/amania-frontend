import { Metadata } from 'next';
import { Suspense } from 'react';
import VerifikasiClient from './VerifikasiClient';

export const metadata: Metadata = {
  title: 'Verifikasi Sertifikat | Amania',
  description: 'Periksa keaslian sertifikat webinar dan kursus Amania dengan nomor sertifikat atau QR code.',
  alternates: { canonical: 'https://amania.id/verifikasi' },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <VerifikasiClient />
    </Suspense>
  );
}
