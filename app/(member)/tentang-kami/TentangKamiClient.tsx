import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpenText, CalendarDays, GraduationCap, Package } from 'lucide-react';
import { ButtonLink, Container, Eyebrow } from '@/app/components/ui/primitives';

const PILLARS = [
  { icon: CalendarDays, title: 'Event & Webinar', text: 'Sesi interaktif bersama praktisi dan akademisi — dari angka kredit dosen hingga strategi karier. Ikut gratis, atau pilih Premium untuk sertifikat dan rekaman.', href: '/events', cta: 'Lihat jadwal' },
  { icon: GraduationCap, title: 'Kursus Online', text: 'Kurikulum bertahap dalam bentuk video yang bisa dipelajari kapan saja, lengkap dengan materi pratinjau dan sertifikat penyelesaian.', href: '/courses', cta: 'Jelajahi kursus' },
  { icon: Package, title: 'E-Produk', text: 'Materi webinar, e-book, dan perangkat AI siap pakai. Sekali beli, berkas tersimpan di Produk Saya dan bisa diunduh kapan saja.', href: '/e-products', cta: 'Lihat katalog' },
  { icon: BookOpenText, title: 'Artikel', text: 'Tulisan ringkas tentang teknologi, pengembangan diri, dan dunia akademik untuk menjaga wawasan Anda tetap tajam.', href: '/articles', cta: 'Baca artikel' },
];

const PRINCIPLES = [
  ['Relevan', 'Topik dipilih dari kebutuhan nyata peserta: regulasi terbaru, keterampilan digital, dan pengembangan karier.'],
  ['Terjangkau', 'Banyak sesi bisa diikuti gratis. Harga premium dibuat ringan, dan voucher diumumkan di halaman Promo.'],
  ['Transparan', 'Pembayaran lewat QRIS dengan bukti yang tersimpan, status pesanan bisa dipantau kapan saja di menu Transaksi.'],
];

export default function TentangKamiClient() {
  return (
    <>
      {/* Pembuka */}
      <section className="border-b border-line">
        <Container className="grid grid-cols-1 gap-10 pt-10 pb-14 md:pt-16 md:pb-20 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <Eyebrow>Tentang Amania</Eyebrow>
            <h1 className="mt-6 font-serif text-[2.4rem] font-semibold leading-[1.05] text-ink text-balance sm:text-6xl">
              Ruang belajar bagi dosen, mahasiswa, dan <em className="text-accent">profesional</em> Indonesia.
            </h1>
          </div>
          <p className="text-lg leading-relaxed text-ink-2 lg:col-span-4">
            Amania menghadirkan webinar, kursus, materi digital, dan tulisan yang membantu Anda melangkah lebih jauh — dalam satu akun.
          </p>
        </Container>
      </section>

      {/* Pilar */}
      <section className="py-14 md:py-20">
        <Container>
          <Eyebrow tone="muted">Apa yang kami sediakan</Eyebrow>
          <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 grid-cols-1">
            {PILLARS.map(({ icon: Icon, title, text, href, cta }) => (
              <Link key={title} href={href} className="group flex flex-col bg-surface p-7 transition-colors hover:bg-sunken/60 md:p-9">
                <Icon size={24} className="text-accent" />
                <p className="mt-5 font-serif text-2xl font-semibold text-ink">{title}</p>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-2">{text}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">{cta}<ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Prinsip */}
      <section className="border-y border-line bg-surface py-14 md:py-20">
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow tone="muted">Cara kami bekerja</Eyebrow>
            <p className="mt-5 font-serif text-3xl font-semibold leading-tight text-ink">Tiga hal yang kami pegang.</p>
          </div>
          <ol className="grid grid-cols-1 gap-8 sm:grid-cols-3 lg:col-span-8">
            {PRINCIPLES.map(([t, d], i) => (
              <li key={t}>
                <span className="font-serif text-4xl font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-3 font-serif text-xl font-semibold text-ink">{t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Ajakan */}
      <section className="py-16 md:py-20">
        <Container className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <p className="max-w-xl font-serif text-3xl font-semibold leading-tight text-ink">Mulai dari webinar gratis berikutnya.</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/events" size="lg">Lihat event</ButtonLink>
            <ButtonLink href="/support" variant="outline" size="lg">Pusat bantuan</ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
