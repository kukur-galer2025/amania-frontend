"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, Award, BadgeCheck, CalendarDays, Check, CheckCircle2, Clock, DownloadCloud, FileText, Gem,
  Link as LinkIcon, Lock, MapPin, Minus, Share2, ShieldCheck, Ticket, Users, Video, X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { rememberRedirect } from '@/app/utils/authRedirect';
import { LoadError } from '@/app/components/AuthGate';
import RichText from '@/app/components/ui/RichText';
import AdSlot from '@/app/components/ads/AdSlot';
import { RecommendedSection } from '@/app/components/recommend/Recommendations';
import { Cover, EventDateArt, EventPhaseBadge } from '@/app/components/ui/cards';
import { Badge, Breadcrumbs, Button, ButtonLink, Container, EmptyState, Eyebrow, Skeleton, StrikePrice, buttonClass } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cx, eventPhase, fmtDate, fmtTime, mediaUrl, parseDate, priceLabel, rupiah, stripHtml } from '@/app/components/ui/format';

type Tier = 'basic' | 'premium';
type Access = 'all' | 'premium' | 'none' | string | null | undefined;

type Speaker = { id: number; name: string; role?: string; photo?: string | null };
type Material = { title: string; type?: string; access_tier?: string };
type EventDetail = {
  id: number;
  slug: string;
  title: string;
  description?: string;
  image?: string | null;
  venue?: string;
  start_time: string;
  end_time: string;
  quota: number;
  basic_price: number;
  premium_price?: number | null;
  certificate_tier?: Access;
  recording_tier?: Access;
  organizer?: { name?: string; avatar?: string | null } | null;
  speakers?: Speaker[];
  materials?: Material[];
  user_registration?: { tier?: string; status?: string } | null;
};

const hasAccess = (rule: Access, tier: Tier) => rule === 'all' || (rule === 'premium' && tier === 'premium');

function useCountdown(start?: string) {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    const target = parseDate(start)?.getTime();
    if (!target) return;
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) { setLabel(null); return; }
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff / 3_600_000) % 24);
      const m = Math.floor((diff / 60_000) % 60);
      setLabel(d > 0 ? `${d} hari ${h} jam lagi` : h > 0 ? `${h} jam ${m} menit lagi` : `${m} menit lagi`);
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [start]);
  return label;
}

export default function EventDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [tier, setTier] = useState<Tier>('basic');
  const [loggedIn, setLoggedIn] = useState(false);
  const [modal, setModal] = useState<'login' | 'registered' | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    // Status login hanya bisa dibaca di browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoggedIn(!!safeStorage.getItem('user') && !!safeStorage.getItem('token'));
  }, []);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/events/${slug}`);
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (res.ok && json?.success) { setEvent(json.data); setStatus('ok'); }
        else setStatus(res.status === 404 || json?.success === false ? 'notfound' : 'error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, reload]);

  const countdown = useCountdown(event?.start_time);

  const downloadPoster = useCallback(async () => {
    const url = mediaUrl(event?.image);
    if (!url) return;
    try {
      const blob = await (await fetch(url, { mode: 'cors' })).blob();
      const href = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href, download: `Poster-${event?.slug || 'Amania'}.jpg` });
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(href);
      toast.success('Poster berhasil diunduh.');
    } catch {
      window.open(url, '_blank');
    }
  }, [event]);

  if (status === 'loading') return <DetailSkeleton />;
  if (status === 'error') return <Container className="py-16"><LoadError title="Detail event belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} /></Container>;
  if (status === 'notfound' || !event) {
    return (
      <Container className="py-16">
        <EmptyState icon={CalendarDays} title="Event tidak ditemukan" description="Event ini mungkin sudah dihapus atau tautannya keliru." action={<ButtonLink href="/events">Lihat semua event</ButtonLink>} />
      </Container>
    );
  }

  const phase = eventPhase(event.start_time, event.end_time);
  const isPast = phase === 'past';
  const soldOut = event.quota <= 0;
  const premium = Number(event.premium_price || 0);
  const reg = event.user_registration;
  const price = tier === 'premium' ? premium : Number(event.basic_price || 0);
  const closed = isPast || soldOut;

  const proceed = () => {
    if (!loggedIn) { setModal('login'); return; }
    if (reg) { setModal('registered'); return; }
    if (soldOut) { toast.error('Maaf, kuota untuk event ini sudah habis.'); return; }
    toast.loading('Mengarahkan ke pendaftaran…', { duration: 1500 });
    router.push(`/checkout?slug=${slug}&tier=${tier}`);
  };

  const ctaLabel = isPast ? 'Event telah selesai' : soldOut ? 'Kuota penuh' : price ? `Daftar · ${rupiah(price)}` : 'Daftar gratis';
  const benefits = [
    { label: 'Akses Zoom live', basic: true, premium: true, icon: Video },
    { label: 'E-tiket di akun Anda', basic: true, premium: true, icon: Ticket },
    { label: 'E-sertifikat', basic: hasAccess(event.certificate_tier, 'basic'), premium: hasAccess(event.certificate_tier, 'premium'), icon: Award },
    { label: 'Rekaman sesi', basic: hasAccess(event.recording_tier, 'basic'), premium: hasAccess(event.recording_tier, 'premium'), icon: Video },
    ...((event.materials?.length ?? 0) > 0 ? [{ label: 'Materi narasumber', basic: event.materials!.some((m) => m.access_tier !== 'premium'), premium: true, icon: FileText }] : []),
  ];
  const sections = [
    { id: 'tentang', label: 'Tentang' },
    ...((event.speakers?.length ?? 0) > 0 ? [{ id: 'narasumber', label: 'Narasumber' }] : []),
    ...((event.materials?.length ?? 0) > 0 ? [{ id: 'materi', label: 'Materi' }] : []),
    ...(premium > 0 ? [{ id: 'akses', label: 'Gratis vs Premium' }] : []),
  ];

  return (
    <>
      {/* ═══════════ KEPALA ═══════════ */}
      <header className="border-b border-line">
        <Container className="pt-8 pb-10 md:pt-10 md:pb-12">
          <div className="flex items-center justify-between gap-4">
            <Breadcrumbs items={[{ label: 'Event', href: '/events' }, { label: event.title }]} />
            <Button variant="outline" size="sm" className="shrink-0" onClick={() => setShareOpen(true)}><Share2 size={15} /> Bagikan</Button>
          </div>
          <div className="mt-8 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <EventPhaseBadge start={event.start_time} end={event.end_time} />
              {event.certificate_tier && event.certificate_tier !== 'none' && <Badge tone="accent"><Award size={12} /> E-sertifikat</Badge>}
              {premium > 0 && <Badge tone="outline"><Gem size={12} /> Ada kelas Premium</Badge>}
            </div>
            <h1 className="mt-5 font-serif text-[2rem] font-semibold leading-[1.1] text-ink text-balance md:text-5xl">{event.title}</h1>
          </div>
          <dl className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-2 lg:grid-cols-4 grid-cols-1">
            {[
              { icon: CalendarDays, k: 'Tanggal', v: fmtDate(event.start_time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) },
              { icon: Clock, k: 'Waktu', v: `${fmtTime(event.start_time)} – ${fmtTime(event.end_time)} WIB` },
              { icon: MapPin, k: 'Tempat', v: event.venue || 'Online' },
              { icon: Users, k: 'Kuota', v: soldOut ? 'Penuh' : `${event.quota.toLocaleString('id-ID')} kursi` },
            ].map((m) => (
              <div key={m.k} className="flex gap-3">
                <m.icon size={18} className="mt-0.5 shrink-0 text-accent" />
                <div className="min-w-0">
                  <dt className="text-[12px] uppercase tracking-[0.12em] text-ink-3">{m.k}</dt>
                  <dd className="mt-0.5 text-[15px] font-medium text-ink">{m.v}</dd>
                </div>
              </div>
            ))}
          </dl>
        </Container>
      </header>

      <Container className="grid grid-cols-1 gap-12 pb-32 pt-10 lg:grid-cols-12 lg:gap-14 lg:pb-20 lg:pt-12">
        {/* ═══════════ KOLOM ISI ═══════════ */}
        <div className="min-w-0 lg:col-span-8">
          <Cover src={event.image} title={event.title} ratio="aspect-video" className={cx('rounded-2xl border border-line', isPast && 'grayscale')} priority fallback={<EventDateArt date={event.start_time} venue={event.venue} />} />

          {sections.length > 1 && (
            <nav className="mt-10 flex gap-6 overflow-x-auto border-b border-line scrollbar-hide" aria-label="Bagian halaman">
              {sections.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="shrink-0 border-b-2 border-transparent pb-3 text-sm text-ink-2 hover:border-line-strong hover:text-ink">{s.label}</a>
              ))}
            </nav>
          )}

          <section id="tentang" className="scroll-mt-[calc(var(--header-h)+1rem)] pt-10">
            <Eyebrow>Tentang webinar</Eyebrow>
            {stripHtml(event.description) ? (
              <RichText html={event.description} quill className="mt-6" />
            ) : (
              <p className="mt-6 text-ink-2">Deskripsi lengkap akan segera diperbarui oleh penyelenggara.</p>
            )}
          </section>

          <AdSlot slot="event_detail" className="mt-12 border-t border-line pt-10" />

          {(event.speakers?.length ?? 0) > 0 && (
            <section id="narasumber" className="scroll-mt-[calc(var(--header-h)+1rem)] border-t border-line pt-10 mt-12">
              <Eyebrow>Narasumber</Eyebrow>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 grid-cols-1">
                {event.speakers!.map((s) => (
                  <div key={s.id} className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
                    <img src={mediaUrl(s.photo) || avatarUrl({ name: s.name })} onError={avatarFallback(s.name)} alt={s.name} className="h-16 w-16 shrink-0 rounded-full object-cover" loading="lazy" />
                    <div className="min-w-0">
                      <p className="font-serif text-lg font-semibold leading-snug text-ink">{s.name}</p>
                      {s.role && <p className="mt-0.5 text-[13.5px] leading-snug text-ink-2">{s.role}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(event.materials?.length ?? 0) > 0 && (
            <section id="materi" className="scroll-mt-[calc(var(--header-h)+1rem)] mt-12 border-t border-line pt-10">
              <Eyebrow>Materi</Eyebrow>
              <p className="mt-4 text-[15px] text-ink-2">Materi berlabel <strong className="text-ink">Premium</strong> dapat dibuka peserta Premium setelah acara.</p>
              <ol className="mt-6 divide-y divide-line border-y border-line">
                {event.materials!.map((m, i) => (
                  <li key={i} className="flex items-center gap-4 py-4">
                    <span className="w-6 font-serif text-lg font-semibold text-ink-3 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                    {m.type === 'video' ? <Video size={18} className="shrink-0 text-ink-3" /> : <FileText size={18} className="shrink-0 text-ink-3" />}
                    <span className="min-w-0 flex-1 text-[15px] font-medium text-ink">{m.title}</span>
                    {m.access_tier === 'premium' ? <Badge tone="accent"><Gem size={11} /> Premium</Badge> : <Badge tone="success">Semua peserta</Badge>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {premium > 0 && (
            <section id="akses" className="scroll-mt-[calc(var(--header-h)+1rem)] mt-12 border-t border-line pt-10">
              <Eyebrow>Pilihan akses</Eyebrow>
              <h2 className="mt-4 font-serif text-2xl font-semibold text-ink md:text-3xl">Gratis atau Premium?</h2>
              <div className="mt-6 overflow-hidden rounded-2xl border border-line">
                <table className="w-full text-left text-[13.5px] sm:text-[14.5px]">
                  <thead className="bg-sunken text-[11px] uppercase tracking-[0.08em] text-ink-3 sm:text-[12.5px] sm:tracking-[0.1em]">
                    <tr>
                      <th className="px-3 py-3.5 font-semibold sm:px-5">Yang Anda dapat</th>
                      <th className="w-[5.5rem] px-2 py-3.5 text-center font-semibold sm:w-32 sm:px-3">Basic<br /><span className="normal-case tracking-normal text-ink">{priceLabel(event.basic_price)}</span>{Number(event.basic_price || 0) > 0 && <><br /><StrikePrice price={event.basic_price} size="xs" badge={false} className="justify-center normal-case tracking-normal" /></>}</th>
                      <th className="w-[5.5rem] bg-accent-soft px-2 py-3.5 text-center font-semibold text-accent-ink sm:w-32 sm:px-3">Premium<br /><span className="normal-case tracking-normal">{rupiah(premium)}</span><br /><StrikePrice price={premium} size="xs" badge={false} className="justify-center normal-case tracking-normal" /></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-surface">
                    {benefits.map((b) => (
                      <tr key={b.label}>
                        <td className="px-3 py-3.5 text-ink sm:px-5"><span className="inline-flex items-center gap-2.5"><b.icon size={16} className="hidden shrink-0 text-ink-3 sm:block" />{b.label}</span></td>
                        <td className="px-2 py-3.5 text-center sm:px-3">{b.basic ? <Check size={18} className="mx-auto text-emerald-600 dark:text-emerald-400" /> : <Minus size={18} className="mx-auto text-ink-3" />}</td>
                        <td className="bg-accent-soft/50 px-2 py-3.5 text-center sm:px-3">{b.premium ? <Check size={18} className="mx-auto text-emerald-600 dark:text-emerald-400" /> : <Minus size={18} className="mx-auto text-ink-3" />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* ═══════════ KOTAK TIKET ═══════════ */}
        <aside className="lg:col-span-4">
          <div className="space-y-5 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <div className="overflow-hidden rounded-2xl border border-line bg-surface">
              {countdown && !isPast && (
                <div className="flex items-center gap-3 bg-navy px-6 py-3.5 text-on-navy">
                  <Clock size={17} className="text-amber-300" />
                  <span className="text-[13.5px]">Dimulai <strong className="font-semibold text-white">{countdown}</strong></span>
                </div>
              )}

              <div className="p-6">
                {reg ? (
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400"><BadgeCheck size={18} /> Anda sudah terdaftar</p>
                    <p className="mt-2 text-[14.5px] text-ink-2">Akses <strong className="uppercase text-ink">{reg.tier}</strong>{reg.status === 'pending' ? ' · pembayaran menunggu konfirmasi' : ''}.</p>
                    {reg.status === 'pending' && <p className="mt-3 rounded-lg bg-accent-soft px-3 py-2.5 text-[13px] text-accent-ink">Selesaikan pembayaran agar ruang kelas aktif.</p>}
                    <ButtonLink href={`/my-events/${slug}`} className="mt-5 w-full" size="lg">Buka ruang kelas <ArrowRight size={17} /></ButtonLink>
                    {reg.status === 'pending' && <ButtonLink href="/transactions" variant="outline" className="mt-2.5 w-full">Lihat tagihan</ButtonLink>}
                  </div>
                ) : (
                  <>
                    <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-3">Pilih akses</p>
                    <div className="mt-4 space-y-3" role="radiogroup">
                      <TierOption active={tier === 'basic'} onClick={() => setTier('basic')} title="Basic" price={priceLabel(event.basic_price)} amount={Number(event.basic_price || 0)} lines={benefits.filter((b) => b.basic).map((b) => b.label)} />
                      {premium > 0 && (
                        <TierOption active={tier === 'premium'} onClick={() => setTier('premium')} title="Premium" price={rupiah(premium)} amount={premium} lines={benefits.filter((b) => b.premium && !b.basic).map((b) => b.label)} highlight />
                      )}
                    </div>
                    <button type="button" onClick={proceed} disabled={closed} className={buttonClass(tier === 'premium' ? 'accent' : 'primary', 'lg', 'mt-6 hidden w-full lg:inline-flex')}>
                      {ctaLabel} {!closed && <ArrowRight size={17} />}
                    </button>
                    {isPast && <p className="mt-3 text-center text-[13px] text-ink-3">Pantau <Link href="/events" className="font-medium text-ink underline underline-offset-4">agenda berikutnya</Link> atau cari materinya di <Link href="/e-products" className="font-medium text-ink underline underline-offset-4">E-Produk</Link>.</p>}
                  </>
                )}
              </div>

              <div className="flex items-center gap-3 border-t border-line px-6 py-4">
                <img src={avatarUrl(event.organizer)} onError={avatarFallback(event.organizer?.name)} alt="" className="h-10 w-10 rounded-full object-cover ring-1 ring-line" />
                <div className="min-w-0">
                  <p className="text-[11.5px] uppercase tracking-[0.12em] text-ink-3">Penyelenggara</p>
                  <p className="flex items-center gap-1 truncate text-sm font-semibold text-ink">{event.organizer?.name || 'Amania'} <ShieldCheck size={14} className="shrink-0 text-emerald-600" /></p>
                </div>
              </div>
            </div>

            {event.image && (
              <Button variant="outline" className="w-full" onClick={downloadPoster}><DownloadCloud size={16} /> Unduh poster</Button>
            )}
          </div>
        </aside>
      </Container>

      {/* Peserta juga mengambil (Apriori) → serupa → populer */}
      <RecommendedSection type="event" id={event.id} />

      {/* Bar daftar (mobile) */}
      {!reg && (
        <div data-mobile-buybar="lg" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.12em] text-ink-3">{tier === 'premium' ? 'Premium' : 'Basic'}</p>
              <StrikePrice price={price} size="xs" badge={false} />
              <p className="font-serif text-xl font-semibold text-ink">{priceLabel(price)}</p>
            </div>
            <button type="button" onClick={proceed} disabled={closed} className={buttonClass(tier === 'premium' ? 'accent' : 'primary', 'lg', 'flex-1')}>
              {isPast ? 'Selesai' : soldOut ? 'Penuh' : 'Daftar sekarang'}
            </button>
          </div>
        </div>
      )}

      {modal && <GateModal kind={modal} event={event} slug={slug} onClose={() => setModal(null)} />}
      {shareOpen && <ShareModal event={event} onClose={() => setShareOpen(false)} />}
    </>
  );
}

/* ------------------------------------------------------------------ */

function TierOption({ active, onClick, title, price, amount, lines, highlight }: { active: boolean; onClick: () => void; title: string; price: string; amount: number; lines: string[]; highlight?: boolean }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cx(
        'w-full rounded-xl border-2 p-4 text-left transition-colors',
        active ? (highlight ? 'border-amber-500 bg-accent-soft' : 'border-ink bg-sunken/60') : 'border-line hover:border-line-strong',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink">{highlight && <Gem size={15} className="text-accent" />}{title}</span>
        <span className="flex flex-col items-end gap-0.5"><StrikePrice price={amount} size="xs" /><span className="font-serif text-xl font-semibold text-ink">{price}</span></span>
      </div>
      {lines.length > 0 && (
        <ul className="mt-2.5 space-y-1 text-[13px] text-ink-2">
          {lines.map((l) => <li key={l} className="flex items-center gap-2"><CheckCircle2 size={14} className="shrink-0 text-emerald-600 dark:text-emerald-400" />{highlight ? `+ ${l}` : l}</li>)}
        </ul>
      )}
    </button>
  );
}

function ModalFrame({ children, onClose, wide }: { children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b1022]/60 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} role="dialog" aria-modal="true">
      <div className={cx('relative w-full rounded-2xl border border-line bg-surface p-7 shadow-2xl', wide ? 'max-w-md' : 'max-w-sm')}>
        <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-3 hover:bg-sunken hover:text-ink"><X size={17} /></button>
        {children}
      </div>
    </div>
  );
}

function GateModal({ kind, event, slug, onClose }: { kind: 'login' | 'registered'; event: EventDetail; slug: string; onClose: () => void }) {
  const router = useRouter();
  if (kind === 'login') {
    return (
      <ModalFrame onClose={onClose}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent-ink"><Lock size={22} /></span>
        <h3 className="mt-5 font-serif text-2xl font-semibold text-ink">Masuk untuk mendaftar</h3>
        <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">Tiket, tautan Zoom, dan sertifikat akan tersimpan di akun Amania Anda.</p>
        <div className="mt-7 flex gap-2.5">
          <Button variant="outline" className="flex-1" onClick={() => { rememberRedirect(`/events/${slug}`); router.push('/register'); }}>Daftar akun</Button>
          <Button className="flex-1" onClick={() => { rememberRedirect(`/events/${slug}`); router.push('/login'); }}>Masuk</Button>
        </div>
      </ModalFrame>
    );
  }
  const reg = event.user_registration;
  return (
    <ModalFrame onClose={onClose}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"><ShieldCheck size={22} /></span>
      <h3 className="mt-5 font-serif text-2xl font-semibold text-ink">Anda sudah terdaftar</h3>
      <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">Akses tiket <strong className="uppercase text-ink">{reg?.tier}</strong> untuk event ini sudah aktif di akun Anda.</p>
      {reg?.status === 'pending' && <p className="mt-4 rounded-lg bg-accent-soft px-3 py-2.5 text-[13px] text-accent-ink">Status tagihan masih <strong>menunggu</strong>. Selesaikan pembayaran untuk membuka ruang kelas.</p>}
      <div className="mt-7 flex gap-2.5">
        <Button variant="outline" className="flex-1" onClick={onClose}>Tutup</Button>
        <ButtonLink href={`/my-events/${slug}`} className="flex-1">Buka kelas</ButtonLink>
      </div>
    </ModalFrame>
  );
}

function ShareModal({ event, onClose }: { event: EventDetail; onClose: () => void }) {
  const text = useMemo(() => {
    const url = `${window.location.origin}/events/${event.slug}`;
    const basic = Number(event.basic_price || 0);
    const premium = Number(event.premium_price || 0);
    const harga = premium > 0 ? `\n▫️ Basic: ${basic ? rupiah(basic) : '*GRATIS*'}\n▫️ Premium: ${rupiah(premium)}` : basic ? rupiah(basic) : '*GRATIS!*';
    return {
      url,
      body: `🎉 *INFO WEBINAR* 🎉\n\n🎓 *"${event.title}"*\n\n${stripHtml(event.description, 150)}\n\n🗓 ${fmtDate(event.start_time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n⏰ ${fmtTime(event.start_time)} – ${fmtTime(event.end_time)} WIB\n📍 ${event.venue || 'Online'}\n\n💰 *BIAYA:* ${harga}\n\n📌 Detail & pendaftaran:\n${url}\n\n_Amania.id_`,
    };
  }, [event]);

  const copy = () => { navigator.clipboard.writeText(text.url); toast.success('Tautan disalin.'); };

  return (
    <ModalFrame onClose={onClose} wide>
      <Eyebrow>Bagikan event</Eyebrow>
      <p className="mt-3 font-serif text-xl font-semibold leading-snug text-ink line-clamp-2">{event.title}</p>
      <div className="mt-5 max-h-36 overflow-y-auto whitespace-pre-line rounded-xl border border-line bg-sunken p-4 text-[12.5px] leading-relaxed text-ink-2 custom-scrollbar">{text.body}</div>
      <div className="mt-5 grid gap-2.5">
        <a href={`https://wa.me/?text=${encodeURIComponent(text.body)}`} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-sm font-semibold text-white hover:bg-[#1fb855]">Bagikan ke WhatsApp</a>
        <a href={`https://t.me/share/url?url=${encodeURIComponent(text.url)}&text=${encodeURIComponent(text.body)}`} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0088cc] text-sm font-semibold text-white hover:bg-[#0077b5]">Bagikan ke Telegram</a>
        <Button variant="outline" onClick={copy}><LinkIcon size={16} /> Salin tautan</Button>
      </div>
    </ModalFrame>
  );
}

function DetailSkeleton() {
  return (
    <Container className="py-10">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-8 h-12 w-3/4" />
      <Skeleton className="mt-3 h-12 w-1/2" />
      <div className="mt-12 grid gap-12 lg:grid-cols-12 grid-cols-1">
        <Skeleton className="aspect-video w-full rounded-2xl lg:col-span-8" />
        <Skeleton className="h-80 w-full rounded-2xl lg:col-span-4" />
      </div>
    </Container>
  );
}
