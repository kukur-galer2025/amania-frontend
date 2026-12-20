import { Metadata } from 'next';
import TicketDashboardClient from './TicketDashboardClient';
import AuthGate from '@/app/components/AuthGate';

export const metadata: Metadata = {
 title: 'Dashboard Tiket Saya | Amania',
 description: 'Kelola pendaftaran kelas, bootcamp, dan akses tiket elektronik Anda di ekosistem Amania.',
 // 🔥 Walaupun privat, kita pasang OpenGraph agar preview link di WA tetap elegan
 openGraph: {
 title: 'Dashboard Tiket Saya | Amania',
 description: 'Pusat kelola tiket dan akses kelas Amania Anda.',
 url: 'https://amania.id/dashboard/ticket',
 siteName: 'Amania Indonesia',
 type: 'website',
 },
 robots: { index: false, follow: false }, // Wajib false untuk privasi user
};

export default function DashboardTicketPage() {
 return <AuthGate feature="Tiket Saya" icon="ticket" description="Lihat status pendaftaran, unggah bukti pembayaran, dan unduh e-ticket Anda."><TicketDashboardClient /></AuthGate>;
}