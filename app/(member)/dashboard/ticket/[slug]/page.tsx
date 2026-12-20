import { Metadata } from 'next';
import { Suspense } from 'react';
import ETicketClient from './ETicketClient';
import { Loader2 } from 'lucide-react';

import AuthGate from '@/app/components/AuthGate';

export const metadata: Metadata = {
 title: 'E-Ticket | Amania Member Area',
 description: 'Akses tiket elektronik resmi Amania Anda di sini. Simpan dan tunjukkan tiket ini saat acara berlangsung.',
 robots: { index: false, follow: false }, 
};

// 🔥 Tangkap parameter slug yang bersifat asinkron (Promise) di Next.js App Router terbaru 🔥
export default async function ETicketServerPage({ 
 params 
}: { 
 params: Promise<{ slug: string }> 
}) {
 // Tunggu URL selesai dibaca oleh server
 const resolvedParams = await params;

 return (
 <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center text-ink-3"><Loader2 size={28} className="animate-spin" /></div>}>
 {/* Lempar slug langsung ke komponen client */}
 <AuthGate feature="E-Ticket" icon="ticket" description="Lihat dan unduh e-ticket untuk program yang Anda ikuti."><ETicketClient slug={resolvedParams.slug} /></AuthGate>
 </Suspense>
 );
}