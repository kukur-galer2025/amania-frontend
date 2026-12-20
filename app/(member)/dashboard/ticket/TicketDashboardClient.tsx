"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Clock, Loader2, MessageCircle, Ticket, Upload, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { ProofUpload } from '@/app/components/ui/payment';
import { Cover, EventDateArt } from '@/app/components/ui/cards';
import { Button, ButtonLink, Container, EmptyState, PageHeader, Skeleton, Stat, Tabs, buttonClass } from '@/app/components/ui/primitives';
import { cx, eventPhase, fmtDate, fmtTime } from '@/app/components/ui/format';

type Reg = {
  id: number; status: string; tier: string; total_amount?: number | string; rejection_reason?: string | null; ticket_code?: string;
  event?: { id: number; slug: string; title: string; image?: string | null; start_time?: string; end_time?: string | null; venue?: string | null } | null;
};
type Filter = 'all' | 'active' | 'pending' | 'rejected';

const approved = (r: Reg) => r.status === 'verified' || r.tier === 'free';

function StatusPill({ r }: { r: Reg }) {
  if (approved(r)) return <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"><CheckCircle2 size={13} />Aktif</span>;
  if (r.status === 'pending') return <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-semibold text-accent-ink"><Clock size={13} />Menunggu verifikasi</span>;
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[12px] font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-400"><XCircle size={13} />Ditolak</span>;
}

export default function TicketDashboardClient() {
  const [regs, setRegs] = useState<Reg[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [filter, setFilter] = useState<Filter>('all');
  const [reupload, setReupload] = useState<Reg | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/my-registrations');
      const json = await res.json();
      if (res.ok && json.success) { setRegs(json.data || []); setStatus('ok'); } else setStatus('error');
    } catch {
      setStatus('error');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const submitReupload = async () => {
    if (!reupload || !file) return;
    setUploading(true);
    const tid = toast.loading('Mengunggah bukti…');
    try {
      const fd = new FormData();
      fd.append('payment_proof', file);
      const res = await apiFetch(`/registrations/${reupload.id}/reupload`, { method: 'POST', body: fd });
      const json = await res.json();
      if (res.ok && json.success) { toast.success('Bukti diperbarui. Menunggu tinjauan admin.', { id: tid }); setReupload(null); setFile(null); load(); }
      else toast.error(json.message || 'Gagal mengunggah.', { id: tid });
    } catch {
      toast.error('Koneksi bermasalah.', { id: tid });
    } finally {
      setUploading(false);
    }
  };

  const counts = { active: regs.filter(approved).length, pending: regs.filter((r) => !approved(r) && r.status === 'pending').length, rejected: regs.filter((r) => !approved(r) && r.status === 'rejected').length };
  const list = regs.filter((r) => filter === 'all' || (filter === 'active' ? approved(r) : !approved(r) && r.status === filter));
  const tabs = [
    { value: 'all' as Filter, label: 'Semua', count: regs.length },
    { value: 'active' as Filter, label: 'Aktif', count: counts.active },
    ...(counts.pending ? [{ value: 'pending' as Filter, label: 'Menunggu', count: counts.pending }] : []),
    ...(counts.rejected ? [{ value: 'rejected' as Filter, label: 'Ditolak', count: counts.rejected }] : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Tiket Saya"
        title="Tiket & pendaftaran"
        lead="Semua pendaftaran event Anda — pantau verifikasi pembayaran, buka e-tiket, dan masuk ke ruang event."
        crumbs={[{ label: 'Tiket Saya' }]}
        aside={status === 'ok' && regs.length > 0 ? (
          <div className="grid grid-cols-3 gap-6">
            <Stat value={regs.length} label="Tiket" />
            <Stat value={counts.active} label="Aktif" />
            <Stat value={counts.pending} label="Menunggu" />
          </div>
        ) : undefined}
      />

      <Container className="py-10 md:py-12">
        {status === 'loading' ? (
          <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 w-full rounded-2xl" />)}</div>
        ) : status === 'error' ? (
          <LoadError title="Tiket belum bisa dimuat" onRetry={() => { setStatus('loading'); load(); }} />
        ) : regs.length === 0 ? (
          <EmptyState icon={Ticket} title="Belum ada tiket" description="Daftar webinar gratis atau premium, dan tiketnya akan tersimpan di sini." action={<ButtonLink href="/events">Cari event</ButtonLink>} />
        ) : (
          <>
            {tabs.length > 2 && <Tabs items={tabs} value={filter} onChange={setFilter} className="mb-8" />}
            <ul className="space-y-5">
              {list.map((r) => {
                const ev = r.event;
                const phase = eventPhase(ev?.start_time, ev?.end_time);
                return (
                  <li key={r.id} className="overflow-hidden rounded-2xl border border-line bg-surface sm:flex">
                    <Link href={ev ? `/events/${ev.slug}` : '#'} className="block sm:w-64 sm:shrink-0">
                      <Cover src={ev?.image} title={ev?.title || 'Event'} ratio="aspect-[16/9] sm:aspect-auto sm:h-full" className="sm:min-h-full" fallback={<EventDateArt date={ev?.start_time} venue={ev?.venue} />} />
                    </Link>
                    {/* sobekan tiket */}
                    <div className="relative hidden w-0 border-l-2 border-dashed border-line sm:block" aria-hidden>
                      <span className="absolute -left-[9px] -top-2.5 h-4 w-4 rounded-full border border-line bg-paper" />
                      <span className="absolute -bottom-2.5 -left-[9px] h-4 w-4 rounded-full border border-line bg-paper" />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill r={r} />
                        <span className={cx('rounded-full px-2.5 py-1 text-[12px] font-semibold', r.tier === 'premium' ? 'bg-navy text-amber-300' : 'bg-sunken text-ink-2')}>{r.tier === 'premium' ? 'Premium' : 'Basic'}</span>
                        {approved(r) && phase === 'past' && <span className="text-[12px] text-ink-3">Event selesai</span>}
                      </div>
                      <p className="mt-3 font-serif text-xl font-semibold leading-snug text-ink line-clamp-2">{ev?.title || 'Event tidak tersedia'}</p>
                      <p className="mt-2 text-[13.5px] text-ink-3">
                        {ev ? `${fmtDate(ev.start_time, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })} · ${fmtTime(ev.start_time)}${ev.end_time ? `–${fmtTime(ev.end_time)}` : ''} WIB` : '—'}
                        {ev?.venue ? ` · ${ev.venue}` : ''}
                      </p>
                      {r.status === 'rejected' && r.rejection_reason && (
                        <p className="mt-3 flex gap-2 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700 dark:bg-red-500/10 dark:text-red-300"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{r.rejection_reason}</p>
                      )}
                      <div className="mt-5 flex flex-wrap gap-2 sm:mt-auto sm:pt-5">
                        {approved(r) && ev ? (
                          <>
                            <Link href={`/my-events/${ev.slug || ev.id}`} className={buttonClass('primary', 'sm')}>Masuk ruang event<ArrowUpRight size={14} /></Link>
                            <Link href={`/dashboard/ticket/${ev.slug}`} className={buttonClass('outline', 'sm')}><Ticket size={14} />E-tiket</Link>
                          </>
                        ) : r.status === 'pending' ? (
                          <p className="text-[13px] text-ink-3">Admin memverifikasi bukti pembayaran Anda (maks. 1×24 jam kerja).</p>
                        ) : (
                          <Button size="sm" variant="danger" onClick={() => { setReupload(r); setFile(null); }}><Upload size={14} />Unggah ulang bukti</Button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-12 flex flex-col items-start gap-4 rounded-2xl bg-sunken px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[14.5px] text-ink-2">Ada kendala tiket, pembayaran, atau perubahan data?</p>
              <a href="https://wa.me/628985477864" target="_blank" rel="noopener noreferrer" className={buttonClass('outline', 'sm')}><MessageCircle size={15} />Hubungi admin</a>
            </div>
          </>
        )}
      </Container>

      {reupload && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0b1022]/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget && !uploading) setReupload(null); }}>
          <div className="w-full rounded-t-2xl border border-line bg-surface p-6 sm:max-w-md sm:rounded-2xl">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">Unggah ulang bukti</p>
            <p className="mt-1 font-serif text-xl font-semibold leading-snug text-ink line-clamp-2">{reupload.event?.title}</p>
            {reupload.rejection_reason && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700 dark:bg-red-500/10 dark:text-red-300">Ditolak karena: {reupload.rejection_reason}</p>}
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
