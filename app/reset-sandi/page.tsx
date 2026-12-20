import { Metadata } from 'next';
import { Suspense } from 'react';
import ResetSandiClient from './ResetSandiClient';
import { Loader2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Buat Kata Sandi Baru | Amania Institute',
  description: 'Masukkan kata sandi baru untuk akun Amania Anda.',
  robots: {
    index: false,
    follow: false,
  }
};

export default function ResetSandiPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-paper text-ink-3"><Loader2 size={28} className="animate-spin" /></div>}>
      <ResetSandiClient />
    </Suspense>
  );
}