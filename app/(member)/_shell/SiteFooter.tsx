import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import { Container } from '@/app/components/ui/primitives';

const COLUMNS = [
  {
    title: 'Jelajahi',
    links: [
      { label: 'Webinar & Event', href: '/events' },
      { label: 'Kursus Online', href: '/courses' },
      { label: 'E-Produk', href: '/e-products' },
      { label: 'Artikel', href: '/articles' },
      { label: 'Promo & Voucher', href: '/promo' },
      { label: 'Kalender Event', href: '/calendar' },
    ],
  },
  {
    title: 'Ruang Belajar',
    links: [
      { label: 'Tiket Saya', href: '/dashboard/ticket' },
      { label: 'Event Saya', href: '/my-events' },
      { label: 'Kursus Saya', href: '/my-courses' },
      { label: 'Sertifikat', href: '/certificates' },
      { label: 'Papan Peringkat', href: '/leaderboard' },
      { label: 'Komunitas', href: '/community' },
    ],
  },
  {
    title: 'Amania',
    links: [
      { label: 'Tentang Kami', href: '/tentang-kami' },
      { label: 'Pusat Bantuan', href: '/support' },
      { label: 'Verifikasi Sertifikat', href: '/verifikasi' },
      { label: 'Kebijakan Privasi', href: '/kebijakan-privasi' },
      { label: 'Syarat & Ketentuan', href: '/syarat-ketentuan' },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="amn-footer mt-auto bg-[#0b1430] text-[#cdd3e3]">
      <Container className="py-14 md:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <img src="/logo-amania.webp" alt="Amania" className="h-8 w-auto brightness-0 invert" loading="lazy" />
            <p className="mt-6 max-w-md font-serif text-2xl leading-snug text-white md:text-[1.75rem]">
              Ruang belajar bagi dosen, mahasiswa, dan profesional Indonesia.
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#9aa3bd]">
              Webinar akademik, kursus terstruktur, materi siap pakai, dan tulisan karier yang membantu Anda melangkah lebih jauh.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="https://wa.me/628985477864" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 px-4 text-[13px] font-medium text-white hover:bg-white/5">
                <MessageCircle size={16} /> WhatsApp Admin
              </a>
              <Link href="/support" className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 px-4 text-[13px] font-medium text-white hover:bg-white/5">
                <Mail size={16} /> Pusat Bantuan
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">{col.title}</p>
                <ul className="mt-5 space-y-3 text-sm">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="group inline-flex items-center gap-1 text-[#cdd3e3] hover:text-white">
                        {l.label}
                        <ArrowUpRight size={13} className="opacity-0 transition-opacity group-hover:opacity-60" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-2 py-6 text-[12.5px] text-[#8a93ad] sm:flex-row">
          <span>© {new Date().getFullYear()} Amania.id · Hak cipta dilindungi.</span>
          <span className="font-serif italic text-[#b9c0d4]">Belajar, berkembang, berkarya.</span>
        </Container>
      </div>
    </footer>
  );
}
