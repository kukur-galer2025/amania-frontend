import { Metadata } from 'next';
import ProfilClient from './ProfilClient';
import AuthGate from '@/app/components/AuthGate';

export const metadata: Metadata = {
 title: 'Pengaturan Profil | Amania',
 description: 'Kelola informasi pribadi, foto profil, dan keamanan akun Amania Anda.',
 robots: { index: false, follow: false }, // Jangan indeks profil pribadi pengguna
};

export default function ProfilPage() {
 return <AuthGate feature="Profil" icon="user" description="Kelola data diri, foto profil, dan keamanan akun Anda."><ProfilClient /></AuthGate>;
}