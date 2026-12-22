"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, CalendarDays, Check, CheckCircle2, Clock, Loader2, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch, SESSION_EXPIRED_EVENT } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { LoadError } from '@/app/components/AuthGate';
import { ProofUpload, QrisPanel, VoucherField, useVoucher } from '@/app/components/ui/payment';
import { Cover, EventDateArt } from '@/app/components/ui/cards';
import { Breadcrumbs, Button, ButtonLink, Container, EmptyState, PromoPriceRows, Skeleton, StrikePrice, buttonClass } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cx, fmtDate, fmtTime, priceLabel, rupiah } from '@/app/components/ui/format';

type Tier = 'free' | 'premium';
type EventData = {
  id: number; slug: string; title: string; image?: string | null; venue?: string | null;
  start_time?: string; end_time?: string | null; basic_price?: number | string | null; premium_price?: number | string | null;
  certificate_tier?: string | null; recording_tier?: string | null;
};
type ShellUser = { name?: string; email?: string; phone?: string | null; avatar?: string | null };

function Step({ n, title, children, done }: { n: number; title: string; children: React.ReactNode; done?: boolean }) {
  return (
    <section className="border-b border-line py-8 first:pt-0 last:border-0">
      <h2 className="flex items-center gap-3 font-serif text-xl font-semibold text-ink">
        <span className={cx('flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold', done ? 'bg-emerald-600 text-white' : 'bg-ink text-paper')}>{done ? <Check size={15} /> : n}</span>
        {title}
      </h2>
      <div className="mt-5 sm:pl-11">{children}</div>
    </section>
  );
}

export default function CheckoutClient() {
  const router = useRouter();
  const params = useSearchParams();
  const slug = params.get('slug');
  const tierParam = params.get('tier');

  const [event, setEvent] = useState<EventData | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [tier, setTier] = useState<Tier>('free');
  const [user, setUser] = useState<ShellUser | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [proof, setProof] = useState<File | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    try { setUser(JSON.parse(safeStorage.getItem('user') || 'null')); } catch { setUser(null); }
  }, []);

  useEffect(() => {
    if (!slug) { setStatus('notfound'); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/events/${slug}`);
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) {
          const ev: EventData = json.data;
          setEvent(ev);
          const hasPremium = Number(ev.premium_price || 0) > 0;
          setTier(tierParam === 'premium' && hasPremium ? 'premium' : tierParam === 'basic' || tierParam === 'free' ? 'free' : hasPremium ? 'premium' : 'free');
          setStatus('ok');
        } else setStatus(res.status === 404 || json.success === false ? 'notfound' : 'error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, tierParam, reload]);

  const basic = Number(event?.basic_price || 0);
  const premium = Number(event?.premium_price || 0);
  const price = tier === 'premium' ? premium || basic : basic;
  const voucher = useVoucher(price, 'event');
  const { clear, loadAvailable } = voucher;
  useEffect(() => { clear(); }, [tier, clear]);
  useEffect(() => { if (price > 0) loadAvailable(); }, [price, loadAvailable]);
  const total = voucher.total;
  const needsProof = total > 0;

  const submit = async () => {
    if (!event) return;
    if (!safeStorage.getItem('token')) { window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)); return; }
    setConfirming(false);
    setBusy(true);
    const tid = toast.loading('Memproses pendaftaran…');
    try {
      const fd = new FormData();
      fd.append('event_id', String(event.id));
      fd.append('tier', tier);
      if (needsProof && proof) fd.append('payment_proof', proof);
      if (voucher.data) fd.append('voucher_code', voucher.data.code);
      const res = await apiFetch('/register-event', { method: 'POST', body: fd });
      const json = await res.json();
      toast.dismiss(tid);
      if (res.ok && json.success !== false) {
        setResult({ ok: true, message: json.message || 'Pendaftaran berhasil!' });
        setTimeout(() => router.push('/dashboard/ticket'), 3500);
      } else if (String(json.message || '').toLowerCase().includes('sudah terdaftar')) {
        setResult({ ok: false, message: json.message });
        setTimeout(() => router.push('/dashboard/ticket'), 4000);
      } else {
        toast.error(json.message || 'Gagal mendaftar.', { duration: 5000 });
      }
    } catch {
      toast.error('Koneksi ke server bermasalah.', { id: tid });
    } finally {
      setBusy(false);
    }
  };

  const review = () => {
    if (needsProof && !proof) { toast.error('Unggah bukti pembayaran terlebih dahulu.'); document.getElementById('langkah-bayar')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (!confirmed) { toast.error('Konfirmasi data peserta terlebih dahulu.'); return; }
    setConfirming(true);
  };

  if (status === 'loading') {
    return <Container className="py-10"><Skeleton className="h-4 w-56" /><div className="mt-10 grid gap-10 lg:grid-cols-12 grid-cols-1"><div className="space-y-6 lg:col-span-7">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 w-full rounded-2xl" />)}</div><Skeleton className="h-96 rounded-2xl lg:col-span-5" /></div></Container>;
  }
  if (status === 'error') return <Container className="py-16"><LoadError title="Data event belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} /></Container>;
  if (status === 'notfound' || !event) {
    return <Container className="py-16"><EmptyState icon={Ticket} title="Event tidak ditemukan" description="Tautan pendaftaran tidak valid atau event sudah dihapus." action={<ButtonLink href="/events">Lihat event lain</ButtonLink>} /></Container>;
  }

  if (result) {
    return (
      <Container size="narrow" className="py-20">
        <div className="flex flex-col items-center rounded-2xl border border-line bg-surface px-6 py-14 text-center">
          <span className={cx('flex h-16 w-16 items-center justify-center rounded-full', result.ok ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-accent-soft text-accent-ink')}>
            {result.ok ? <CheckCircle2 size={32} /> : <AlertTriangle size={30} />}
          </span>
          <p className="mt-6 font-serif text-3xl font-semibold text-ink">{result.ok ? 'Pendaftaran terkirim' : 'Anda sudah terdaftar'}</p>
          <p className="mt-3 max-w-md text-[15.5px] leading-relaxed text-ink-2">{result.message}</p>
          {result.ok && needsProof && <p className="mt-2 text-sm text-ink-3">Tiket aktif setelah admin memverifikasi bukti pembayaran (maks. 1×24 jam kerja).</p>}
          <p className="mt-8 flex items-center gap-2 text-sm text-ink-3"><Loader2 size={15} className="animate-spin" />Membuka Tiket Saya…</p>
          <ButtonLink href="/dashboard/ticket" variant="outline" className="mt-4">Buka sekarang</ButtonLink>
        </div>
      </Container>
    );
  }

  const tiers: { value: Tier; title: string; price: number; note: string }[] = [
    { value: 'free', title: 'Basic', price: basic, note: basic ? 'Akses sesi live' : 'Ikut sesi live tanpa biaya' },
    ...(premium > 0 ? [{ value: 'premium' as Tier, title: 'Premium', price: premium, note: [event.certificate_tier === 'premium' && 'sertifikat', event.recording_tier === 'premium' && 'rekaman'].filter(Boolean).length ? `Termasuk ${[event.certificate_tier === 'premium' && 'e-sertifikat', event.recording_tier === 'premium' && 'rekaman'].filter(Boolean).join(' & ')}` : 'Akses penuh semua fasilitas' }] : []),
  ];

  const summary = (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <Cover src={event.image} title={event.title} ratio="aspect-[16/9]" fallback={<EventDateArt date={event.start_time} venue={event.venue} />} />
      <div className="p-6">
        <p className="font-serif text-lg font-semibold leading-snug text-ink">{event.title}</p>
        <ul className="mt-3 space-y-1.5 text-[13.5px] text-ink-2">
          <li className="flex items-center gap-2"><CalendarDays size={14} className="text-ink-3" />{fmtDate(event.start_time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</li>
          <li className="flex items-center gap-2"><Clock size={14} className="text-ink-3" />{fmtTime(event.start_time)} WIB</li>
          {event.venue && <li className="flex items-center gap-2"><MapPin size={14} className="text-ink-3" />{event.venue}</li>}
        </ul>
        <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-[14.5px]">
          <PromoPriceRows label={`Tiket ${tier === 'premium' ? 'Premium' : 'Basic'}`} price={price} />
          {voucher.data && <div className="flex justify-between text-emerald-700 dark:text-emerald-400"><dt>Voucher {voucher.data.code}</dt><dd>−{rupiah(voucher.data.discount_amount)}</dd></div>}
        </dl>
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-sm text-ink-2">Total bayar</span>
          <span className="font-serif text-3xl font-semibold text-ink">{priceLabel(total)}</span>
        </div>
        <button type="button" onClick={review} disabled={busy} className={buttonClass(tier === 'premium' ? 'accent' : 'primary', 'lg', 'mt-6 hidden w-full lg:inline-flex')}>
          {busy && <Loader2 size={16} className="animate-spin" />}{total ? 'Kirim pendaftaran' : 'Daftar sekarang'}
        </button>
        <p className="mt-4 flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-3"><ShieldCheck size={15} className="mt-0.5 shrink-0" />Data Anda hanya dipakai untuk tiket dan sertifikat event ini.</p>
      </div>
    </div>
  );

  return (
    <>
      <Container className="pt-8 pb-32 lg:pb-20">
        <Breadcrumbs items={[{ label: 'Event', href: '/events' }, { label: event.title, href: `/events/${event.slug}` }, { label: 'Pendaftaran' }]} />
        <h1 className="mt-8 font-serif text-[2rem] font-semibold leading-tight text-ink md:text-4xl">Pendaftaran event</h1>

        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-14 grid-cols-1">
          <div className="min-w-0 lg:col-span-7">
            <Step n={1} title="Pilih tiket" done={tiers.length === 1}>
              <div className={cx('grid gap-3', tiers.length > 1 && 'sm:grid-cols-2')}>
                {tiers.map((t) => {
                  const active = tier === t.value;
                  return (
                    <button key={t.value} type="button" onClick={() => setTier(t.value)} aria-pressed={active}
                      className={cx('flex items-start gap-3 rounded-xl border p-4 text-left transition-colors', active ? 'border-ink bg-surface ring-1 ring-ink' : 'border-line bg-surface hover:border-line-strong')}>
                      <span className={cx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border', active ? 'border-ink bg-ink text-paper' : 'border-line-strong')}>{active && <Check size={12} strokeWidth={3} />}</span>
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><span className="font-semibold text-ink">{t.title}</span><span className="font-serif text-lg font-semibold text-ink">{priceLabel(t.price)}</span><StrikePrice price={t.price} size="xs" /></span>
                        <span className="mt-0.5 block text-[13px] text-ink-3">{t.note}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </Step>

            <Step n={2} title="Data peserta" done={confirmed}>
              <div className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
                <img src={avatarUrl(user)} onError={avatarFallback(user?.name)} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                <div className="min-w-0 flex-1 text-[14px]">
                  <p className="truncate font-semibold text-ink">{user?.name || '—'}</p>
                  <p className="truncate text-ink-3">{user?.email}{user?.phone ? ` · ${user.phone}` : ''}</p>
                </div>
                <Link href="/profil" className="shrink-0 text-sm font-medium text-accent-ink hover:underline">Ubah</Link>
              </div>
              <label className="mt-4 flex cursor-pointer items-start gap-3 text-[14px] leading-relaxed text-ink-2">
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[var(--amn-ink)]" />
                <span>Nama, gelar, dan kontak di atas sudah benar untuk keperluan <strong className="text-ink">penerbitan sertifikat</strong>.</span>
              </label>
            </Step>

            {price > 0 ? (
              <Step n={3} title="Pembayaran" done={!!proof}>
                <div id="langkah-bayar" className="space-y-6">
                  <VoucherField voucher={voucher} amount={price} />
                  {needsProof ? (
                    <>
                      <QrisPanel amount={total} />
                      <ProofUpload file={proof} onChange={setProof} />
                    </>
                  ) : (
                    <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">Voucher menutup seluruh biaya — tidak perlu membayar.</p>
                  )}
                </div>
              </Step>
            ) : (
              <Step n={3} title="Selesai">
                <p className="text-[15px] text-ink-2">Tiket ini gratis. Tekan <strong className="text-ink">Daftar sekarang</strong> dan tiket langsung tersimpan di menu Tiket Saya.</p>
              </Step>
            )}
          </div>

          <aside className="lg:col-span-5">
            <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">{summary}</div>
          </aside>
        </div>
      </Container>

      <div data-mobile-buybar="lg" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="flex items-center gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.12em] text-ink-3">Total bayar</p>
            {!voucher.data && <StrikePrice price={total} size="xs" badge={false} />}
            <p className="font-serif text-xl font-semibold text-ink">{priceLabel(total)}</p>
          </div>
          <button type="button" onClick={review} disabled={busy} className={buttonClass(tier === 'premium' ? 'accent' : 'primary', 'lg', 'ml-auto')}>{busy && <Loader2 size={16} className="animate-spin" />}{total ? 'Kirim' : 'Daftar'}</button>
        </div>
      </div>

      {confirming && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0b1022]/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirming(false); }}>
          <div className="w-full rounded-t-2xl border border-line bg-surface p-6 sm:max-w-md sm:rounded-2xl">
            <p className="font-serif text-2xl font-semibold text-ink">Kirim pendaftaran?</p>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
              Tiket <strong className="text-ink">{tier === 'premium' ? 'Premium' : 'Basic'}</strong> untuk “{event.title}”
              {total ? <> dengan total <strong className="text-ink">{rupiah(total)}</strong>. Pastikan bukti pembayaran sudah sesuai.</> : '.'}
            </p>
            <p className="mt-3 text-[13px] text-ink-3">Kategori tiket tidak dapat diubah setelah terdaftar.</p>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setConfirming(false)}>Periksa lagi</Button>
              <Button variant={tier === 'premium' ? 'accent' : 'primary'} className="flex-1" onClick={submit}>Ya, kirim</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
