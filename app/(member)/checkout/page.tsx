import { Metadata } from 'next';
import { Suspense } from 'react';
import CheckoutClient from './CheckoutClient';
import { Loader2 } from 'lucide-react';

import AuthGate from '@/app/components/AuthGate';

export const metadata: Metadata = {
 title: 'Daftar Program | Amania Checkout',
 description: 'Amankan kursi Anda sekarang. Pilih opsi tiket Anda dan bergabunglah dengan program unggulan Amania Institute.',
 robots: { index: false, follow: false }, 
};

export default function CheckoutPage() {
 return (
 // Suspense diperlukan karena CheckoutClient membaca query string.
 <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center text-ink-3"><Loader2 size={28} className="animate-spin" /></div>}>
 <AuthGate feature="Pendaftaran Program" icon="ticket" description="Masuk atau buat akun gratis untuk mendaftar program ini. Data profil Anda akan terisi otomatis."><CheckoutClient /></AuthGate>
 </Suspense>
 );
}