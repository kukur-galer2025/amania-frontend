import React from 'react';
import Link from 'next/link';
import LegalDoc, { type LegalSection } from '@/app/components/ui/LegalDoc';

const SECTIONS: LegalSection[] = [
  {
    title: 'Pendahuluan',
    body: 'Selamat datang di Amania. Kami sangat menghargai privasi Anda dan berkomitmen untuk melindungi data pribadi Anda. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, dan melindungi informasi Anda saat menggunakan platform edukasi kami.',
  },
  {
    title: 'Informasi yang Kami Kumpulkan',
    body: 'Kami dapat mengumpulkan data pribadi berikut untuk keperluan operasional layanan:',
    items: [
      'Nama lengkap dan alamat email saat Anda mendaftar.',
      'Nomor telepon untuk keperluan verifikasi dan komunikasi penting.',
      'Data transaksi (kami TIDAK menyimpan data kartu, ini diproses aman oleh Tripay).',
      'Data riwayat keikutsertaan Event/Webinar dan progres akses E-Product.',
    ],
  },
  {
    title: 'Penggunaan Informasi',
    body: 'Informasi yang dikumpulkan digunakan semata-mata untuk:',
    items: [
      'Memberikan akses ke layanan Katalog E-Product, Event & Webinar, serta Artikel.',
      'Memproses pembayaran dan verifikasi transaksi digital Anda.',
      'Mengirimkan notifikasi terkait akun, pembelian, atau pembaruan sistem.',
      'Meningkatkan kualitas layanan dan pengalaman pengguna di platform Amania.',
    ],
  },
  {
    title: 'Keamanan Data',
    body: 'Kami mengimplementasikan standar keamanan yang ketat untuk melindungi data Anda dari akses, perubahan, atau penghancuran yang tidak sah. Data kata sandi (password) Anda dienkripsi secara satu arah menggunakan standar keamanan industri terenkripsi (Bcrypt).',
  },
  {
    title: 'Hubungi Kami',
    body: (
      <>
        Jika Anda memiliki pertanyaan mengenai Kebijakan Privasi ini, silakan hubungi kami melalui WhatsApp di{' '}
        <a href="https://wa.me/628985477864" target="_blank" rel="noopener noreferrer" className="font-medium text-accent-ink underline underline-offset-4">+62 898-5477-864</a>{' '}
        atau melalui menu <Link href="/support" className="font-medium text-accent-ink underline underline-offset-4">Pusat Bantuan</Link>.
      </>
    ),
  },
];

export default function KebijakanPrivasiClient() {
  return (
    <LegalDoc
      eyebrow="Kebijakan Privasi"
      title="Bagaimana kami menjaga data Anda."
      lead="Ringkasan data yang kami kumpulkan, untuk apa data itu dipakai, dan cara kami melindunginya."
      sections={SECTIONS}
      related={{ href: '/syarat-ketentuan', label: 'Baca Syarat & Ketentuan' }}
    />
  );
}
