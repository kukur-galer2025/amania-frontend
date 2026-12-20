import React from 'react';
import { ArrowUpRight, Headset, Megaphone, MessagesSquare } from 'lucide-react';
import { Container, PageHeader } from '@/app/components/ui/primitives';

const WA = '628122718132';
const wa = (text: string) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

const CHANNELS = [
  {
    icon: MessagesSquare,
    kicker: 'Grup WhatsApp',
    title: 'Ruang Diskusi',
    text: 'Grup WhatsApp interaktif khusus peserta Amania. Bertanya, berbagi tips, dan selesaikan tantangan bersama-sama.',
    cta: 'Gabung grup diskusi',
    href: wa('Halo Admin Amania, saya ingin bergabung ke grup diskusi...'),
  },
  {
    icon: Megaphone,
    kicker: 'Saluran utama',
    title: 'Jejaring Komunitas',
    text: 'Saluran utama untuk mendapatkan informasi event eksklusif, peluang karier, dan memperluas relasi di ekosistem Amania.',
    cta: 'Masuk saluran utama',
    href: wa('Halo Admin Amania, saya ingin bergabung ke komunitas utama...'),
  },
  {
    icon: Headset,
    kicker: 'Jam kerja 09.00 – 17.00 WIB',
    title: 'Pusat Bantuan',
    text: 'Hubungi customer support resmi Amania untuk kendala verifikasi tagihan, akses akun, klaim sertifikat, maupun keluhan lainnya.',
    cta: 'Hubungi admin',
    href: wa('Halo Admin Amania, saya membutuhkan bantuan terkait...'),
  },
];

export default function CommunityClient() {
  return (
    <>
      <PageHeader
        eyebrow="Komunitas"
        title="Belajar lebih seru bersama-sama."
        lead="Berdiskusi, berbagi wawasan, dan dapatkan kabar event terbaru langsung dari tim serta sesama peserta Amania."
        crumbs={[{ label: 'Komunitas' }]}
      />

      <Container className="py-12 md:py-16">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
          {CHANNELS.map(({ icon: Icon, kicker, title, text, cta, href }, i) => (
            <a key={title} href={href} target="_blank" rel="noopener noreferrer" className={`group flex flex-col p-7 transition-colors md:p-8 ${i === 0 ? 'bg-navy text-white' : 'bg-surface hover:bg-sunken/60'}`}>
              <span className={`flex h-12 w-12 items-center justify-center rounded-full ${i === 0 ? 'bg-white/10 text-amber-300' : 'bg-accent-soft text-accent-ink'}`}><Icon size={22} /></span>
              <p className={`mt-6 text-[11.5px] font-semibold uppercase tracking-[0.14em] ${i === 0 ? 'text-amber-300' : 'text-accent-ink'}`}>{kicker}</p>
              <p className={`mt-2 font-serif text-2xl font-semibold ${i === 0 ? 'text-white' : 'text-ink'}`}>{title}</p>
              <p className={`mt-3 flex-1 text-[15px] leading-relaxed ${i === 0 ? 'text-white/70' : 'text-ink-2'}`}>{text}</p>
              <span className={`mt-8 inline-flex items-center gap-1.5 text-sm font-semibold ${i === 0 ? 'text-amber-300' : 'text-ink'}`}>
                {cta}<ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </a>
          ))}
        </div>

        <div className="mt-14 grid gap-8 border-t border-line pt-10 md:grid-cols-3 grid-cols-1">
          {[
            ['Saling bantu', 'Ajukan pertanyaan seputar materi webinar atau kursus, peserta lain dan tim kami akan membantu.'],
            ['Kabar lebih awal', 'Jadwal webinar, voucher, dan materi baru diumumkan lebih dulu di saluran komunitas.'],
            ['Jaga etika', 'Hormati sesama anggota, hindari spam dan promosi tanpa izin admin.'],
          ].map(([t, d]) => (
            <div key={t}>
              <p className="font-serif text-lg font-semibold text-ink">{t}</p>
              <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{d}</p>
            </div>
          ))}
        </div>
      </Container>
    </>
  );
}
