"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, MessageCircle, SearchX } from 'lucide-react';

import { Chips, Container, PageHeader, SearchField } from '@/app/components/ui/primitives';
import { cx } from '@/app/components/ui/format';

type Faq = { category: 'Pembayaran' | 'Program' | 'Sertifikat' | 'Akun'; q: string; a: React.ReactNode; text: string };

const ADMIN_WA = 'https://wa.me/628122718132?text=Halo%20Admin%20Amania,%20saya%20membutuhkan%20bantuan%20terkait...';

const faq = (category: Faq['category'], q: string, a: string, extra?: React.ReactNode): Faq => ({ category, q, a: extra ?? a, text: a });

const FAQS: Faq[] = [
  faq('Pembayaran', 'Metode pembayaran apa saja yang diterima?', 'Semua pembayaran di Amania memakai QRIS. Pindai kode QRIS dari aplikasi m-banking atau dompet digital apa pun, lalu unggah bukti pembayarannya di jendela pembayaran.'),
  faq('Pembayaran', 'Berapa lama proses verifikasi pembayaran?', 'Setelah bukti pembayaran diunggah, admin memverifikasi pesanan Anda maksimal 1x24 jam kerja. Status pesanan dapat dipantau di menu Transaksi.',
    <>Setelah bukti pembayaran diunggah, admin memverifikasi pesanan Anda maksimal 1x24 jam kerja. Status pesanan dapat dipantau di menu <Link href="/transactions" className="font-medium text-accent-ink underline underline-offset-4">Transaksi</Link>.</>),
  faq('Pembayaran', 'Bagaimana jika saya salah mentransfer nominal pembayaran?', 'Segera hubungi Admin melalui WhatsApp dengan melampirkan bukti transfer agar pesanan Anda dapat dibantu verifikasi.'),
  faq('Pembayaran', 'Apakah ada biaya layanan/admin tambahan?', 'Tidak ada biaya admin tambahan. Anda cukup membayar total yang tertera di jendela pembayaran, setelah potongan voucher bila ada.'),
  faq('Pembayaran', 'Bagaimana cara memakai kode voucher?', 'Salin kode dari halaman Promo, lalu tempelkan di kolom voucher pada jendela pembayaran. Total akan berkurang otomatis sebelum Anda memindai QRIS.',
    <>Salin kode dari halaman <Link href="/promo" className="font-medium text-accent-ink underline underline-offset-4">Promo</Link>, lalu tempelkan di kolom voucher pada jendela pembayaran. Total akan berkurang otomatis sebelum Anda memindai QRIS.</>),
  faq('Program', 'Apakah saya bisa membatalkan pendaftaran event atau E-Product?', 'Sesuai Kebijakan Pengembalian Dana (Refund) kami, produk digital dan tiket event yang sudah dibeli bersifat final dan tidak dapat dibatalkan atau di-refund.'),
  faq('Program', 'Apakah Live Event (Webinar) mendapatkan tayangan ulang?', 'Tergantung paket. Setiap halaman event menampilkan tabel Gratis vs Premium yang menjelaskan apakah rekaman tersedia untuk semua peserta atau khusus peserta Premium.'),
  faq('Program', 'Di mana saya bisa mendapatkan tautan Zoom meeting?', 'Tautan (Link) meeting akan muncul secara otomatis di halaman detail event/kelas minimal 30 menit sebelum acara resmi dimulai.'),
  faq('Program', 'Bagaimana cara mendapatkan file presentasi pemateri?', 'File presentasi (PDF/Slide) biasanya akan diunggah oleh panitia di bagian materi pada detail event setelah acara selesai.'),
  faq('Sertifikat', 'Di mana saya bisa mengunduh e-sertifikat kegiatan?', 'E-sertifikat akan muncul di menu Sertifikat (jika tersedia untuk event tersebut) setelah Anda menyelesaikan seluruh rangkaian acara dan mengisi absensi kehadiran.'),
  faq('Sertifikat', 'Terdapat kesalahan nama di sertifikat, apakah bisa diperbaiki?', 'Tentu. Pastikan profil Anda sudah diperbarui dengan nama yang benar, lalu hubungi tim Admin untuk memproses cetak ulang sertifikat secara manual.'),
  faq('Sertifikat', 'Apakah sertifikat Amania memiliki kredibilitas?', 'E-sertifikat kami dilengkapi dengan sistem validasi barcode unik yang dapat dipindai oleh pihak perekrut (HRD) untuk memastikan keasliannya.'),
  faq('Akun', 'Bagaimana cara mengubah informasi profil saya?', 'Buka menu Profil (klik foto profil di kanan atas) untuk memperbarui nama, foto, dan kontak pribadi Anda.'),
  faq('Akun', 'Saya lupa kata sandi, bagaimana cara masuk kembali?', 'Klik tautan "Lupa kata sandi" pada halaman masuk. Kami akan mengirimkan instruksi pemulihan ke alamat email Anda.',
    <>Klik tautan <Link href="/lupa-sandi" className="font-medium text-accent-ink underline underline-offset-4">Lupa kata sandi</Link> pada halaman masuk. Kami akan mengirimkan instruksi pemulihan ke alamat email Anda.</>),
  faq('Akun', 'Apakah satu akun Amania boleh diakses oleh beberapa orang?', 'Tidak diperbolehkan. Untuk menjaga hak cipta dan keamanan data Anda, sistem kami dapat mendeteksi dan memblokir aktivitas masuk dari lokasi/perangkat yang mencurigakan secara bersamaan.'),
];

const CATS = ['Semua', 'Pembayaran', 'Program', 'Sertifikat', 'Akun'] as const;
type Cat = (typeof CATS)[number];

export default function SupportClient() {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<Cat>('Semua');
  const [open, setOpen] = useState<string | null>(FAQS[0].q);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FAQS.filter((f) => (cat === 'Semua' || f.category === cat) && (!q || `${f.q} ${f.text}`.toLowerCase().includes(q)));
  }, [search, cat]);

  const chips = CATS.map((c) => ({ value: c, label: c, count: c === 'Semua' ? FAQS.length : FAQS.filter((f) => f.category === c).length }));

  return (
    <>
      <PageHeader
        eyebrow="Pusat Bantuan"
        title="Ada yang bisa kami bantu?"
        lead="Jawaban untuk pertanyaan yang paling sering ditanyakan seputar pembayaran, event, sertifikat, dan akun."
        crumbs={[{ label: 'Bantuan' }]}
      >
        <SearchField value={search} onChange={setSearch} placeholder="Cari pertanyaan, mis. sertifikat, voucher, Zoom…" className="max-w-xl" />
      </PageHeader>

      <Container className="grid grid-cols-1 gap-12 py-12 md:py-16 lg:grid-cols-12 lg:gap-14">
        <div className="min-w-0 lg:col-span-8">
          <Chips items={chips} value={cat} onChange={setCat} className="mb-8" />

          {items.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center">
              <SearchX size={26} className="text-ink-3" strokeWidth={1.6} />
              <p className="mt-4 font-serif text-xl font-semibold text-ink">Pertanyaan tidak ditemukan</p>
              <p className="mt-1 text-[15px] text-ink-2">Coba kata kunci lain, atau tanyakan langsung ke admin.</p>
            </div>
          ) : (
            <div className="divide-y divide-line border-y border-line">
              {items.map((f) => {
                const isOpen = open === f.q;
                return (
                  <div key={f.q}>
                    <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : f.q)} className="flex w-full items-start gap-4 py-5 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{f.category}</span>
                        <span className="mt-1 block font-serif text-lg font-semibold leading-snug text-ink">{f.q}</span>
                      </span>
                      <ChevronDown size={19} className={cx('mt-6 shrink-0 text-ink-3 transition-transform', isOpen && 'rotate-180')} />
                    </button>
                    {isOpen && <p className="-mt-1 pb-6 pr-8 text-[15.5px] leading-relaxed text-ink-2">{f.a}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="rounded-2xl bg-navy p-7 text-white lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <MessageCircle size={26} className="text-amber-300" />
            <p className="mt-4 font-serif text-2xl font-semibold leading-snug">Belum menemukan jawabannya?</p>
            <p className="mt-2 text-[14.5px] leading-relaxed text-white/70">Tim admin siap membantu kendala verifikasi pembayaran, akses akun, dan klaim sertifikat.</p>
            <a href={ADMIN_WA} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-amber-400 text-sm font-semibold text-navy hover:bg-amber-300">
              <MessageCircle size={17} />Chat admin via WhatsApp
            </a>
            <p className="mt-3 text-center text-[12.5px] text-white/50">Jam kerja: 09.00 – 17.00 WIB</p>
          </div>
        </aside>
      </Container>
    </>
  );
}
