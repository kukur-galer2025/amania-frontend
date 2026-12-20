"use client";

import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, ScanLine, ShoppingBag, TicketPercent } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { AdCreative } from '@/app/components/ads/AdSlot';
import type { Advertisement } from '@/app/components/ads/slots';
import { ButtonLink, Container, EmptyState, PageHeader, SectionHeader, Skeleton } from '@/app/components/ui/primitives';
import { cx, fmtDate, rupiah } from '@/app/components/ui/format';

type Voucher = {
  id: number; code: string; name?: string; discount_type: string; discount_value: number;
  min_purchase?: number | null; applicable_to?: string | null; expires_at?: string | null;
};
type Ad = Advertisement;

const SCOPE: Record<string, string> = { all: 'Semua produk', e_product: 'E-Produk', course: 'Kursus', event: 'Event' };

function VoucherTicket({ v }: { v: Voucher }) {
  const [copied, setCopied] = useState(false);
  const percent = v.discount_type === 'percent' || v.discount_type === 'percentage';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(v.code);
      setCopied(true);
      toast.success(`Kode ${v.code} disalin.`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Gagal menyalin kode.');
    }
  };
  return (
    <div className="relative flex overflow-hidden rounded-2xl border border-line bg-surface">
      {/* sisi nilai */}
      <div className="flex w-28 shrink-0 flex-col items-center justify-center bg-navy px-3 py-6 text-center text-white sm:w-32">
        <p className="font-serif text-3xl font-semibold leading-none text-amber-300">{percent ? `${Number(v.discount_value)}%` : rupiah(v.discount_value).replace('Rp', 'Rp ')}</p>
        <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-white/60">potongan</p>
      </div>
      {/* sobekan */}
      <div className="relative w-0 border-l-2 border-dashed border-line" aria-hidden>
        <span className="absolute -left-[9px] -top-2.5 h-4 w-4 rounded-full border border-line bg-paper" />
        <span className="absolute -bottom-2.5 -left-[9px] h-4 w-4 rounded-full border border-line bg-paper" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{SCOPE[v.applicable_to || 'all'] || 'Semua produk'}</p>
        <p className="mt-1 font-serif text-lg font-semibold leading-snug text-ink">{v.name || 'Voucher diskon'}</p>
        <ul className="mt-2 space-y-0.5 text-[13px] text-ink-3">
          {!!Number(v.min_purchase) && <li>Min. belanja {rupiah(v.min_purchase)}</li>}
          <li>{v.expires_at ? `Berlaku s.d. ${fmtDate(v.expires_at, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Tanpa batas waktu'}</li>
        </ul>
        <button
          type="button"
          onClick={copy}
          className={cx('mt-4 flex h-10 items-center justify-between gap-3 rounded-lg border border-dashed px-3 font-mono text-sm font-semibold tracking-wider transition-colors',
            copied ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'border-line-strong text-ink hover:border-accent')}
        >
          <span className="truncate">{v.code}</span>
          <span className="flex shrink-0 items-center gap-1.5 font-sans text-[12.5px] font-medium tracking-normal">{copied ? <><Check size={14} />Disalin</> : <><Copy size={14} />Salin</>}</span>
        </button>
      </div>
    </div>
  );
}

export default function PromoClient() {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [vRes, aRes] = await Promise.all([apiFetch('/vouchers/available'), apiFetch('/advertisements?placement=promo')]);
        const [vJson, aJson] = await Promise.all([vRes.json().catch(() => null), aRes.json().catch(() => null)]);
        if (cancelled) return;
        if (!vRes.ok && !aRes.ok) { setStatus('error'); return; }
        setVouchers(vJson?.success ? vJson.data || [] : []);
        setAds(aJson?.success ? aJson.data || [] : []);
        setStatus('ok');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  return (
    <>
      <PageHeader
        eyebrow="Promo & Voucher"
        title="Hemat lebih banyak untuk belajar."
        lead="Kumpulan kode voucher dan penawaran yang sedang berlaku. Salin kodenya, lalu tempelkan saat membayar event, kursus, atau e-produk."
        crumbs={[{ label: 'Promo' }]}
      />

      <Container className="py-12 md:py-16">
        {status === 'loading' ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
        ) : status === 'error' ? (
          <LoadError title="Promo belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : (
          <div className="space-y-16">
            <section>
              <SectionHeader eyebrow="Voucher aktif" title={vouchers.length ? `${vouchers.length} kode siap dipakai` : 'Kode voucher'} />
              {vouchers.length ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">{vouchers.map((v) => <VoucherTicket key={v.id} v={v} />)}</div>
              ) : (
                <EmptyState
                  icon={TicketPercent}
                  title="Belum ada voucher aktif"
                  description="Voucher baru biasanya dibagikan menjelang event besar. Pantau halaman ini atau ikuti webinar gratis kami."
                  action={<ButtonLink href="/events" variant="outline">Lihat event gratis</ButtonLink>}
                />
              )}
            </section>

            {ads.length > 0 && (
              <section>
                <SectionHeader eyebrow="Penawaran" title="Sedang berlangsung" />
                <div className="grid grid-cols-1 gap-8">
                  {ads.map((ad, n) => (
                    <figure key={ad.id}>
                      <div className="relative aspect-[2/1] overflow-hidden rounded-xl bg-sunken ring-1 ring-inset ring-line sm:aspect-[4/1]">
                        <AdCreative ad={ad} format="banner" eager={n === 0} />
                      </div>
                      <figcaption className="mt-3 flex items-center justify-between gap-3">
                        <span className="font-serif text-lg font-semibold text-ink">{ad.title || 'Promo Amania'}</span>
                        {ad.url && <a href={ad.url} target="_blank" rel="sponsored noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-ink-2 hover:text-ink">Lihat promo<ArrowUpRight size={16} /></a>}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </Container>

      <section className="border-t border-line bg-surface py-14">
        <Container>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3">Cara memakai voucher</p>
          <ol className="mt-8 grid gap-8 md:grid-cols-3 grid-cols-1">
            {[
              { icon: Copy, title: 'Salin kode', text: 'Tekan tombol salin pada voucher yang sesuai dengan produk yang ingin Anda beli.' },
              { icon: ShoppingBag, title: 'Buka pembayaran', text: 'Pilih event, kursus, atau e-produk, lalu tekan tombol beli untuk membuka pembayaran.' },
              { icon: ScanLine, title: 'Tempel & bayar', text: 'Tempel kode di kolom voucher. Total otomatis berkurang sebelum Anda memindai QRIS.' },
            ].map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-4">
                <span className="font-serif text-3xl font-semibold leading-none text-accent">{i + 1}</span>
                <div>
                  <p className="flex items-center gap-2 font-serif text-lg font-semibold text-ink"><Icon size={17} className="text-ink-3" />{title}</p>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  );
}
