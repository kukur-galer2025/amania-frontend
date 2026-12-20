import React from 'react';
import LegalDoc, { type LegalSection } from '@/app/components/ui/LegalDoc';

const SECTIONS: LegalSection[] = [
  {
    title: 'Penerimaan Syarat',
    body: 'Dengan mengakses, mendaftar, dan menggunakan platform pembelajaran Amania (termasuk pendaftaran Event dan pembelian E-Product), Anda menyatakan setuju dan tunduk sepenuhnya pada Syarat dan Ketentuan ini. Jika Anda tidak menyetujui salah satu poin dari ketentuan ini, Anda tidak diperkenankan menggunakan layanan kami.',
  },
  {
    title: 'Pendaftaran & Autentikasi Akun',
    body: 'Pengguna diwajibkan memberikan informasi yang akurat, lengkap, dan terbaru saat membuat akun di Amania. Anda bertanggung jawab penuh atas aktivitas apa pun yang terjadi di bawah akun Anda, serta berkewajiban menjaga kerahasiaan kata sandi (password) Anda. Amania tidak bertanggung jawab atas kerugian yang diakibatkan oleh kelalaian Anda dalam menjaga akun.',
  },
  {
    title: 'Kebijakan Pembelian & Pembayaran',
    items: [
      'Seluruh harga yang tertera untuk Katalog Event Premium dan E-Product Digital adalah harga final.',
      'Pembayaran diproses secara aman melalui pihak ketiga (Tripay Payment Gateway). Pengguna wajib mengikuti instruksi pembayaran dan tenggat waktu yang diberikan oleh gateway.',
      'Akses materi (link Zoom untuk Event atau tautan unduhan untuk E-Product) akan diberikan secara otomatis setelah sistem kami memverifikasi pembayaran Anda.',
    ],
  },
  {
    title: 'Kebijakan Pengembalian Dana (Refund)',
    body: 'Mengingat sifat layanan kami yang berupa distribusi aset digital (E-Book, Modul, Template) dan akses kelas virtual secara instan, semua transaksi pembelian bersifat final dan tidak dapat dibatalkan atau dikembalikan (non-refundable), kecuali terjadi kegagalan teknis murni dari server Amania yang menyebabkan produk gagal diakses dalam waktu 2x24 jam setelah pembayaran lunas.',
  },
  {
    title: 'Hak Kekayaan Intelektual',
    body: 'Seluruh materi E-Product, modul pembelajaran, rekaman webinar, dan konten artikel di dalam Amania adalah hak cipta penuh milik Amania dan kontributor resminya. Anda dilarang keras untuk menyalin, menyebarluaskan, mendistribusikan ulang, atau memperjualbelikan materi apa pun dari platform ini tanpa persetujuan tertulis secara sah dari kami. Pelanggaran terhadap hak cipta ini dapat diproses sesuai dengan hukum yang berlaku di Indonesia.',
  },
];

export default function SyaratKetentuanClient() {
  return (
    <LegalDoc
      eyebrow="Syarat & Ketentuan"
      title="Aturan main menggunakan Amania."
      lead="Ketentuan yang berlaku saat Anda membuat akun, mendaftar event, dan membeli produk di Amania."
      sections={SECTIONS}
      related={{ href: '/kebijakan-privasi', label: 'Baca Kebijakan Privasi' }}
    />
  );
}
