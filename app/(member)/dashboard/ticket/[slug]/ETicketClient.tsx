"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Download, Loader2, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { Breadcrumbs, Button, ButtonLink, Container, EmptyState, Skeleton } from '@/app/components/ui/primitives';
import { fmtDate, fmtTime } from '@/app/components/ui/format';

type Reg = {
  id: number; status: string; tier: string; ticket_code: string; name?: string; email?: string;
  event: { slug: string; title: string; start_time?: string; end_time?: string | null; venue?: string | null };
};

const qr = (code: string) => `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(code)}&margin=0`;

/** Tiket lanskap berukuran tetap — dipakai untuk ekspor PDF (210×84 mm). Warna tetap terang agar hasil cetak konsisten. */
function TicketArt({ t, id }: { t: Reg; id?: string }) {
  const premium = t.tier === 'premium';
  return (
    <div id={id} style={{ width: 1050, height: 420, fontFamily: 'var(--font-sans, system-ui)' }} className="flex overflow-hidden bg-white text-[#0f1b3d]">
      <div className="relative flex flex-1 flex-col justify-between bg-[#0f1b3d] p-12 text-white">
        <div className="flex items-center justify-between">
          <img src="/logo-amania.webp" alt="Amania" className="h-8 w-auto brightness-0 invert" />
          <span className={`rounded-full px-4 py-1.5 text-[13px] font-bold uppercase tracking-[0.18em] ${premium ? 'bg-amber-400 text-[#0f1b3d]' : 'bg-white/10 text-white'}`}>{premium ? 'Premium' : 'Basic'}</span>
        </div>
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.2em] text-amber-300">E-Tiket Event</p>
          <p style={{ fontFamily: 'var(--font-source-serif), Georgia, serif' }} className="mt-3 line-clamp-2 text-[34px] font-semibold leading-[1.15]">{t.event.title}</p>
        </div>
        <div className="grid grid-cols-3 gap-6 text-[15px]">
          <div><p className="text-[11px] uppercase tracking-[0.16em] text-white/50">Tanggal</p><p className="mt-1 font-semibold">{fmtDate(t.event.start_time, { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
          <div><p className="text-[11px] uppercase tracking-[0.16em] text-white/50">Waktu</p><p className="mt-1 font-semibold">{fmtTime(t.event.start_time)}{t.event.end_time ? `–${fmtTime(t.event.end_time)}` : ''} WIB</p></div>
          <div><p className="text-[11px] uppercase tracking-[0.16em] text-white/50">Tempat</p><p className="mt-1 truncate font-semibold">{t.event.venue || 'Online'}</p></div>
        </div>
      </div>
      <div className="relative w-0 border-l-[3px] border-dashed border-[#d9d4c7]">
        <span className="absolute -left-[14px] -top-3.5 h-6 w-6 rounded-full bg-[#f7f5f0]" />
        <span className="absolute -bottom-3.5 -left-[14px] h-6 w-6 rounded-full bg-[#f7f5f0]" />
      </div>
      <div className="flex w-[330px] flex-col items-center justify-between bg-white p-10 text-center">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#6b7280]">Peserta</p>
          <p className="mt-1 line-clamp-1 text-[18px] font-bold">{t.name || '—'}</p>
          <p className="line-clamp-1 text-[13px] text-[#6b7280]">{t.email}</p>
        </div>
        <img src={qr(t.ticket_code)} alt={`QR ${t.ticket_code}`} crossOrigin="anonymous" className="h-36 w-36" />
        <p className="font-mono text-[15px] font-bold tracking-[0.12em]">{t.ticket_code}</p>
      </div>
    </div>
  );
}

export default function ETicketClient({ slug }: { slug: string }) {
  const [ticket, setTicket] = useState<Reg | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/my-registrations');
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) { setTicket((json.data || []).find((r: Reg) => r.event?.slug === slug) || null); setStatus('ok'); }
        else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, reload]);

  const download = async () => {
    const el = document.getElementById('premium-ticket-visual');
    if (!el || !ticket) return;
    setDownloading(true);
    const tid = toast.loading('Menyiapkan e-tiket…');
    try {
      const dataUrl = await toPng(el, { quality: 1, pixelRatio: 3, backgroundColor: '#ffffff' });
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [210, 84] });
      pdf.addImage(dataUrl, 'PNG', 0, 0, 210, 84);
      pdf.save(`Amania_Ticket_${ticket.ticket_code}.pdf`);
      toast.success('E-tiket berhasil diunduh.', { id: tid });
    } catch {
      toast.error('Gagal membuat PDF.', { id: tid });
    } finally {
      setDownloading(false);
    }
  };

  if (status === 'loading') return <Container size="narrow" className="py-12"><Skeleton className="h-4 w-48" /><Skeleton className="mt-8 h-[28rem] w-full rounded-2xl" /></Container>;
  if (status === 'error') return <Container className="py-16"><LoadError title="E-tiket belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} /></Container>;
  if (!ticket || ticket.status === 'rejected') {
    return <Container className="py-16"><EmptyState icon={Ticket} title="E-tiket tidak tersedia" description={ticket ? 'Pendaftaran ini ditolak. Unggah ulang bukti pembayaran di Tiket Saya.' : 'Anda belum terdaftar di event ini.'} action={<ButtonLink href="/dashboard/ticket">Ke Tiket Saya</ButtonLink>} /></Container>;
  }
  if (ticket.status === 'pending') {
    return <Container className="py-16"><EmptyState icon={Clock} title="Menunggu verifikasi" description="E-tiket terbit setelah admin memverifikasi bukti pembayaran Anda (maks. 1×24 jam kerja)." action={<ButtonLink href="/dashboard/ticket" variant="outline">Kembali ke Tiket Saya</ButtonLink>} /></Container>;
  }

  const ev = ticket.event;
  const premium = ticket.tier === 'premium';

  return (
    <Container size="narrow" className="py-8 md:py-12">
      <Breadcrumbs items={[{ label: 'Tiket Saya', href: '/dashboard/ticket' }, { label: 'E-tiket' }]} />

      {/* Tiket responsif untuk layar */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_60px_-40px_rgba(15,27,61,0.5)]">
        <div className="bg-navy p-7 text-white sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-amber-300">E-Tiket Event</p>
            <span className={`rounded-full px-3 py-1 text-[11.5px] font-bold uppercase tracking-[0.14em] ${premium ? 'bg-amber-400 text-navy' : 'bg-white/10'}`}>{premium ? 'Premium' : 'Basic'}</span>
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold leading-snug sm:text-3xl">{ev.title}</h1>
          <dl className="mt-7 grid grid-cols-2 gap-5 text-[14px] sm:grid-cols-3">
            <div><dt className="text-[11px] uppercase tracking-[0.14em] text-white/50">Tanggal</dt><dd className="mt-1 font-semibold">{fmtDate(ev.start_time, { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>
            <div><dt className="text-[11px] uppercase tracking-[0.14em] text-white/50">Waktu</dt><dd className="mt-1 font-semibold">{fmtTime(ev.start_time)}{ev.end_time ? `–${fmtTime(ev.end_time)}` : ''} WIB</dd></div>
            <div className="col-span-2 sm:col-span-1"><dt className="text-[11px] uppercase tracking-[0.14em] text-white/50">Tempat</dt><dd className="mt-1 font-semibold">{ev.venue || 'Online'}</dd></div>
          </dl>
        </div>
        <div className="relative h-0 border-t-2 border-dashed border-line" aria-hidden>
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper" />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper" />
        </div>
        <div className="flex flex-col items-center gap-6 p-7 sm:flex-row sm:p-9">
          <div className="rounded-xl bg-white p-3 ring-1 ring-line"><img src={qr(ticket.ticket_code)} alt={`QR ${ticket.ticket_code}`} className="h-36 w-36" /></div>
          <div className="text-center sm:text-left">
            <p className="text-[11px] uppercase tracking-[0.14em] text-ink-3">Peserta</p>
            <p className="mt-1 font-serif text-xl font-semibold text-ink">{ticket.name || '—'}</p>
            <p className="text-[14px] text-ink-3">{ticket.email}</p>
            <p className="mt-4 text-[11px] uppercase tracking-[0.14em] text-ink-3">Kode tiket</p>
            <p className="mt-1 font-mono text-lg font-bold tracking-[0.12em] text-ink">{ticket.ticket_code}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={download} disabled={downloading} className="sm:flex-1">{downloading ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />}Unduh PDF</Button>
        <ButtonLink href={`/my-events/${ev.slug}`} size="lg" variant="outline" className="sm:flex-1">Masuk ruang event</ButtonLink>
      </div>
      <Link href="/dashboard/ticket" className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink"><ArrowLeft size={16} />Semua tiket</Link>

      {/* Versi cetak (di luar layar) */}
      <div aria-hidden className="pointer-events-none fixed -left-[12000px] top-0">
        <TicketArt t={ticket} id="premium-ticket-visual" />
      </div>
    </Container>
  );
}
