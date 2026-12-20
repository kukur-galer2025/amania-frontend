import { Metadata } from 'next';
import CartClient from './CartClient';
import AuthGate from '@/app/components/AuthGate';

export const metadata: Metadata = {
 title: 'Keranjang Belanja - Amania',
 description: 'Kelola aset digital pilihan Anda sebelum melakukan pembayaran.',
};

export default function CartPage() {
 return (
 <div className="w-full">
 <AuthGate feature="Keranjang" icon="cart" description="Simpan e-produk pilihan Anda dan bayar semuanya sekaligus."><CartClient /></AuthGate>
 </div>
 );
}