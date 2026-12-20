"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, CheckCircle2, Clock, Eye, GraduationCap, Loader2, Package, Receipt, Upload, X, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { ProofUpload } from '@/app/components/ui/payment';
import { Cover } from '@/app/components/ui/cards';
import { Button, ButtonLink, Chips, Container, EmptyState, PageHeader, SearchField, Skeleton, Tabs, buttonClass } from '@/app/components/ui/primitives';
import { cx, fmtDateTime, mediaUrl, parseDate, priceLabel, tidyTitle } from '@/app/components/ui/format';

type Kind = 'event' | 'eproduct' | 'course';
type State = 'success' | 'pending' | 'failed';
type Row = {
  key: string; kind: Kind; id: number; title: string; image?: string | null; detail?: string;
  amount: number; rawStatus: string; state: State; created_at: string; ref: string;
  proof?: string | null; checkoutUrl?: string | null; method?: string | null; reason?: string | null;
  openHref?: string; canReupload: boolean;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
const SUCCESS = ['verified', 'paid', 'success', 'settled'];
const FAILED = ['rejected', 'failed', 'expired', 'refund'];

function classify(status: string, createdAt: string, checkoutUrl?: string | null, expired?: number | string | null): State {
  const s = (status || '').toLowerCase();
  if (SUCCESS.includes(s)) return 'success';
  if (FAILED.includes(s)) return 'failed';
  // Tagihan payment gateway kedaluwarsa setelah batas waktunya; bukti manual tetap menunggu verifikasi.
  if (checkoutUrl) {
    const limit = expired ? Number(expired) * 1000 : (parseDate(createdAt)?.getTime() || 0) + 86400000;
    if (Date.now() > limit) return 'failed';
  }
  return 'pending';
}

function normalize(events: any[], products: any[], courses: any[]): Row[] {
  const rows: Row[] = [];
  for (const t of events) {
    const amount = Number(t.total_amount || 0);
    rows.push({
      key: `ev-${t.id}`, kind: 'event', id: t.id, title: t.event?.title || 'Event tidak tersedia', image: t.event?.image,
      detail: `Tiket ${t.tier === 'premium' ? 'Premium' : 'Basic'}${t.ticket_code ? ` · ${t.ticket_code}` : ''}`,
      amount, rawStatus: t.status, state: classify(t.status, t.created_at), created_at: t.created_at,
      ref: t.ticket_code || `REG-${t.id}`, proof: t.payment_proof, reason: t.rejection_reason,
      openHref: t.event?.slug ? `/my-events/${t.event.slug}` : '/dashboard/ticket',
      canReupload: amount > 0 && (t.status || '').toLowerCase() === 'rejected',
    });
  }
  for (const t of products) {
    const items = (t.items || []).map((i: any) => i.product).filter(Boolean);
    const first = items[0];
    const state = classify(t.status, t.created_at, t.checkout_url, t.expired_time);
    rows.push({
      key: `ep-${t.id}`, kind: 'eproduct', id: t.id, title: items.length ? items.map((p: any) => tidyTitle(p.title)).join(', ') : 'E-produk', image: first?.cover_image,
      detail: items.length > 1 ? `${items.length} produk` : first?.category?.name || 'E-Produk',
      amount: Number(t.amount || 0), rawStatus: t.status, state, created_at: t.created_at,
      ref: t.reference || `TRX-EP-${t.id}`, proof: t.payment_proof, checkoutUrl: t.checkout_url, method: t.payment_method, reason: t.rejection_reason,
      openHref: items.length === 1 && first?.slug ? `/my-e-products/${first.slug}` : '/my-e-products',
      canReupload: ['rejected', 'failed'].includes((t.status || '').toLowerCase()),
    });
  }
  for (const t of courses) {
    const s = (t.status || '').toLowerCase();
    rows.push({
      key: `cr-${t.id}`, kind: 'course', id: t.id, title: t.course?.title || 'Kursus', image: t.course?.thumbnail, detail: 'Kursus online',
      amount: Number(t.amount || 0), rawStatus: t.status, state: classify(t.status, t.created_at, t.checkout_url, t.expired_time), created_at: t.created_at,
      ref: t.reference || `TRX-CR-${t.id}`, proof: t.payment_proof, checkoutUrl: t.checkout_url, method: t.payment_method, reason: t.rejection_reason,
      openHref: t.course?.slug ? `/learn/${t.course.slug}` : '/my-courses',
      canReupload: ['rejected', 'failed'].includes(s) && (!!t.payment_proof || t.payment_method === 'MANUAL_QRIS'),
    });
  }
  return rows.sort((a, b) => (parseDate(b.created_at)?.getTime() || 0) - (parseDate(a.created_at)?.getTime() || 0));
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const KIND_META: Record<Kind, { label: string; icon: typeof CalendarDays; open: string; empty: string; browse: string }> = {
  event: { label: 'Event', icon: CalendarDays, open: 'Buka event', empty: 'Belum ada pendaftaran event.', browse: '/events' },
  eproduct: { label: 'E-Produk', icon: Package, open: 'Buka produk', empty: 'Belum ada pembelian e-produk.', browse: '/e-products' },
  course: { label: 'Kursus', icon: GraduationCap, open: 'Mulai belajar', empty: 'Belum ada pembelian kursus.', browse: '/courses' },
};

function StatusBadge({ row }: { row: Row }) {
  if (row.state === 'success') return <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"><CheckCircle2 size={13} />Berhasil</span>;
  if (row.state === 'failed') {
    const s = row.rawStatus?.toLowerCase();
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[12px] font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-400"><XCircle size={13} />{s === 'rejected' ? 'Ditolak' : 'Kedaluwarsa'}</span>;
  }
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-semibold text-accent-ink"><Clock size={13} />{row.checkoutUrl ? 'Menunggu pembayaran' : 'Menunggu verifikasi'}</span>;
}

export default function TransactionsClient() {
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [kind, setKind] = useState<'all' | Kind>('all');
  const [state, setState] = useState<'all' | State>('all');
  const [search, setSearch] = useState('');
  const [proofView, setProofView] = useState<string | null>(null);
  const [reupload, setReupload] = useState<Row | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    try {
      const [rE, rP, rC] = await Promise.all([apiFetch('/my-registrations'), apiFetch('/my-eproduct-transactions'), apiFetch('/my-course-transactions')]);
      const [jE, jP, jC] = await Promise.all([rE.json().catch(() => null), rP.json().catch(() => null), rC.json().catch(() => null)]);
      if (!rE.ok && !rP.ok && !rC.ok) { setStatus('error'); return; }
      setRows(normalize(jE?.success ? jE.data || [] : [], jP?.success ? jP.data || [] : [], jC?.success ? jC.data || [] : []));
      setStatus('ok');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => ({
    success: rows.filter((r) => r.state === 'success').length,
    pending: rows.filter((r) => r.state === 'pending').length,
    failed: rows.filter((r) => r.state === 'failed').length,
  }), [rows]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => (kind === 'all' || r.kind === kind) && (state === 'all' || r.state === state) && (!q || `${r.title} ${r.ref}`.toLowerCase().includes(q)));
  }, [rows, kind, state, search]);

  const submitReupload = async () => {
    if (!reupload || !file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('payment_proof', file);
      const path = reupload.kind === 'event' ? `/registrations/${reupload.id}/reupload` : reupload.kind === 'eproduct' ? `/e-product-transactions/${reupload.id}/reupload` : `/course-transactions/${reupload.id}/reupload`;
      const res = await apiFetch(path, { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok && json.success) { toast.success(json.message || 'Bukti baru terkirim.'); setReupload(null); setFile(null); load(); }
      else toast.error(json.message || 'Gagal mengunggah ulang bukti.');
    } catch {
      toast.error('Koneksi bermasalah.');
    } finally {
      setUploading(false);
    }
  };

  const kindTabs = [
    { value: 'all' as const, label: 'Semua', count: rows.length },
    ...(['event', 'eproduct', 'course'] as Kind[]).map((k) => ({ value: k, label: KIND_META[k].label, count: rows.filter((r) => r.kind === k).length })),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Transaksi"
        title="Riwayat pembayaran"
        lead="Pantau status verifikasi pembayaran untuk event, e-produk, dan kursus Anda."
        crumbs={[{ label: 'Transaksi' }]}
        aside={status === 'ok' && rows.length > 0 ? (
          <div className="grid grid-cols-3 gap-6">
            {([['success', 'Berhasil', 'text-emerald-700 dark:text-emerald-400'], ['pending', 'Menunggu', 'text-accent-ink'], ['failed', 'Gagal', 'text-red-700 dark:text-red-400']] as const).map(([k, l, c]) => (
              <button key={k} type="button" onClick={() => setState(state === k ? 'all' : k)} className="text-left">
                <p className={cx('font-serif text-3xl font-semibold tabular-nums', c)}>{counts[k]}</p>
                <p className={cx('mt-1 text-[12px] uppercase tracking-[0.12em]', state === k ? 'font-semibold text-ink' : 'text-ink-3')}>{l}</p>
              </button>
            ))}
          </div>
        ) : undefined}
      />

      <Container className="py-10 md:py-12">
        {status === 'loading' ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}</div>
        ) : status === 'error' ? (
          <LoadError title="Transaksi belum bisa dimuat" onRetry={() => { setStatus('loading'); load(); }} />
        ) : rows.length === 0 ? (
          <EmptyState icon={Receipt} title="Belum ada transaksi" description="Riwayat pendaftaran event, pembelian e-produk, dan kursus akan muncul di sini." action={<ButtonLink href="/events">Lihat event</ButtonLink>} />
        ) : (
          <>
            <div className="flex flex-col gap-4 border-b border-line pb-5 xl:flex-row xl:items-end xl:justify-between">
              <Tabs items={kindTabs} value={kind} onChange={setKind} />
              <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:justify-between xl:justify-end">
                <Chips items={[{ value: 'all' as const, label: 'Semua status' }, { value: 'success' as const, label: 'Berhasil' }, { value: 'pending' as const, label: 'Menunggu' }, { value: 'failed' as const, label: 'Gagal' }]} value={state} onChange={setState} />
                <SearchField value={search} onChange={setSearch} placeholder="Judul atau nomor referensi…" className="md:w-64 md:shrink-0" />
              </div>
            </div>

            {visible.length === 0 ? (
              <div className="py-16 text-center">
                <p className="font-serif text-xl font-semibold text-ink">Tidak ada transaksi yang cocok</p>
                <p className="mt-1 text-[15px] text-ink-2">{kind !== 'all' && !search && state === 'all' ? KIND_META[kind].empty : 'Ubah filter atau kata kunci pencarian.'}</p>
                {kind !== 'all' && !search && state === 'all' && <ButtonLink href={KIND_META[kind].browse} variant="outline" className="mt-5">Jelajahi {KIND_META[kind].label.toLowerCase()}</ButtonLink>}
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {visible.map((r) => {
                  const Icon = KIND_META[r.kind].icon;
                  return (
                    <li key={r.key} className="flex flex-col gap-4 py-6 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 flex-1 gap-4">
                        <Cover src={r.image} title={r.title} ratio="aspect-square" className="w-16 shrink-0 rounded-lg sm:w-20" titleSize="sm" fit={r.kind === 'eproduct' ? 'contain' : 'cover'} />
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink-3"><Icon size={13} />{KIND_META[r.kind].label}<span aria-hidden>·</span><span className="font-mono normal-case tracking-normal">{r.ref}</span></p>
                          <p className="mt-1 font-serif text-[1.05rem] font-semibold leading-snug text-ink line-clamp-2">{r.title}</p>
                          <p className="mt-1 text-[13px] text-ink-3">{r.detail} · {fmtDateTime(r.created_at)}</p>
                          {r.state === 'failed' && r.reason && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700 dark:bg-red-500/10 dark:text-red-300"><strong>Alasan:</strong> {r.reason}</p>}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 sm:w-56 sm:flex-col sm:items-end sm:justify-start">
                        <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                          <p className="font-serif text-xl font-semibold tabular-nums text-ink">{priceLabel(r.amount)}</p>
                          <StatusBadge row={r} />
                        </div>
                        <div className="flex flex-wrap gap-2 sm:justify-end">
                          {r.state === 'success' && r.openHref && <Link href={r.openHref} className={buttonClass('primary', 'sm')}>{KIND_META[r.kind].open}<ArrowUpRight size={14} /></Link>}
                          {r.state === 'pending' && r.checkoutUrl && <a href={r.checkoutUrl} target="_blank" rel="noopener noreferrer" className={buttonClass('accent', 'sm')}>Bayar sekarang</a>}
                          {r.canReupload && <Button size="sm" variant="danger" onClick={() => { setReupload(r); setFile(null); }}><Upload size={14} />Unggah ulang</Button>}
                          {r.proof && <Button size="sm" variant="outline" onClick={() => setProofView(mediaUrl(r.proof))}><Eye size={14} />Bukti</Button>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </Container>

      {proofView && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b1022]/80 p-4 backdrop-blur-sm" onMouseDown={() => setProofView(null)} role="dialog" aria-modal="true" aria-label="Bukti pembayaran">
          <button type="button" onClick={() => setProofView(null)} aria-label="Tutup" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"><X size={20} /></button>
          <img src={proofView} alt="Bukti pembayaran" className="max-h-[88vh] max-w-full rounded-xl object-contain" onMouseDown={(e) => e.stopPropagation()} />
        </div>
      )}

      {reupload && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0b1022]/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget && !uploading) setReupload(null); }}>
          <div className="w-full rounded-t-2xl border border-line bg-surface p-6 sm:max-w-md sm:rounded-2xl">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">Unggah ulang bukti</p>
            <p className="mt-1 font-serif text-xl font-semibold leading-snug text-ink line-clamp-2">{reupload.title}</p>
            {reupload.reason && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700 dark:bg-red-500/10 dark:text-red-300">Ditolak karena: {reupload.reason}</p>}
            <div className="mt-5"><ProofUpload file={file} onChange={setFile} label="Bukti pembayaran baru" /></div>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setReupload(null)} disabled={uploading}>Batal</Button>
              <Button className="flex-1" onClick={submitReupload} disabled={!file || uploading}>{uploading && <Loader2 size={15} className="animate-spin" />}Kirim bukti</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
