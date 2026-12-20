import { Metadata } from 'next';
import MyEventsClient from './MyEventsClient';
import AuthGate from '@/app/components/AuthGate';

export const metadata: Metadata = {
 title: 'Kelas Saya | Amania',
 description: 'Akses semua program masterclass, webinar, dan bootcamp yang sedang Anda ikuti di ekosistem Amania.',
 robots: { 
 index: false, // ⚠️ PENTING: Melindungi privasi kelas user dari Google
 follow: false 
 },
 openGraph: {
 title: 'Kelas Saya | Amania',
 description: 'Pusat akses kelas dan pembelajaran Anda.',
 siteName: 'Amania Indonesia',
 type: 'website',
 }
};

export default function MyEventsPage() {
 return <AuthGate feature="Event Saya" icon="ticket" description="Lihat jadwal, tautan kelas, rekaman, dan materi dari semua webinar dan event yang Anda ikuti."><MyEventsClient /></AuthGate>;
}