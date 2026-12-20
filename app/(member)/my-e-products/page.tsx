import { Metadata } from 'next';
import MyEProductsClient from './MyEProductsClient';
import AuthGate from '@/app/components/AuthGate';

export const metadata: Metadata = {
 title: 'Koleksi E-Produk Saya | Amania',
 description: 'Akses semua produk digital premium yang telah Anda beli.',
};

export default function MyEProductsPage() {
 return <AuthGate feature="Koleksi E-Produk" icon="library" description="Akses dan unduh e-book, template, dan materi digital yang Anda miliki."><MyEProductsClient /></AuthGate>;
}