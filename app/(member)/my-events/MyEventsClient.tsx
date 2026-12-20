"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CalendarCheck, Clock } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { Cover, EventDateArt, EventPhaseBadge } from '@/app/components/ui/cards';
import { ButtonLink, CardGridSkeleton, Container, EmptyState, PageHeader, SearchField, Tabs } from '@/app/components/ui/primitives';
import { eventPhase, fmtDate, fmtTime, parseDate } from '@/app/components/ui/format';

type Reg = { id: number; status: string; tier: string; event?: { id: number; slug: string; title: string; image?: string | null; start_time?: string; end_time?: string | null; venue?: string | null } | null };
type Filter = 'all' | 'upcoming' | 'past';

function countdown(start?: string) {
  const d = parseDate(start);
  if (!d) return null;
  const diff = d.getTime() - Date.now();
  if (diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return days > 0 ? `${days} hari ${hours} jam lagi` : hours > 0 ? `${hours} jam ${mins} menit lagi` : `${mins} menit lagi`;
}

export default function MyEventsClient() {
  const [regs, setRegs] = useState<Reg[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/my-registrations');
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) { setRegs((json.data || []).filter((r: Reg) => r.status === 'verified' && r.event)); setStatus('ok'); }
        else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  const isPast = (r: Reg) => eventPhase(r.event?.start_time, r.event?.end_time) === 'past';
  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return regs
      .filter((r) => (filter === 'all' || (filter === 'past' ? isPast(r) : !isPast(r))) && (!q || r.event!.title.toLowerCase().includes(q)))
      .sort((a, b) => {
        // Yang akan datang (terdekat dulu), lalu yang sudah lewat (terbaru dulu).
        const pa = isPast(a), pb = isPast(b);
        if (pa !== pb) return pa ? 1 : -1;
        const ta = parseDate(a.event?.start_time)?.getTime() || 0, tb = parseDate(b.event?.start_time)?.getTime() || 0;
        return pa ? tb - ta : ta - tb;
      });
  }, [regs, filter, search]);

  const upcoming = regs.filter((r) => !isPast(r)).length;

  return (
    <>
      <PageHeader
        eyebrow="Event Saya"
        title="Ruang event Anda"
        lead="Event yang sudah terverifikasi. Buka ruang event untuk tautan Zoom, materi, rekaman, dan sertifikat."
        crumbs={[{ label: 'Event Saya' }]}
      />

      <Container className="py-10 md:py-12">
        {status === 'loading' ? (
          <CardGridSkeleton count={3} />
        ) : status === 'error' ? (
          <LoadError title="Event belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : regs.length === 0 ? (
          <EmptyState icon={CalendarCheck} title="Belum ada event aktif" description="Event muncul di sini setelah pendaftaran Anda terverifikasi. Cek status pendaftaran di Tiket Saya." action={<div className="flex flex-wrap justify-center gap-3"><ButtonLink href="/events">Cari event</ButtonLink><ButtonLink href="/dashboard/ticket" variant="outline">Tiket Saya</ButtonLink></div>} />
        ) : (
          <>
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <Tabs items={[{ value: 'all' as Filter, label: 'Semua', count: regs.length }, { value: 'upcoming' as Filter, label: 'Akan datang', count: upcoming }, { value: 'past' as Filter, label: 'Selesai', count: regs.length - upcoming }]} value={filter} onChange={setFilter} />
              <SearchField value={search} onChange={setSearch} placeholder="Cari event…" className="md:w-72" />
            </div>
            {list.length === 0 ? (
              <p className="py-16 text-center text-[15px] text-ink-2">Tidak ada event yang cocok.</p>
            ) : (
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((r) => {
                  const ev = r.event!;
                  const left = countdown(ev.start_time);
                  return (
                    <Link key={r.id} href={`/my-events/${ev.slug || ev.id}`} className="group flex flex-col">
                      <div className="relative">
                        <Cover src={ev.image} title={ev.title} ratio="aspect-[16/10]" className="rounded-xl" fallback={<EventDateArt date={ev.start_time} venue={ev.venue} />} imgClassName="transition-transform duration-500 group-hover:scale-[1.03]" />
                        <EventPhaseBadge start={ev.start_time} end={ev.end_time} className="absolute right-3 top-3" />
                      </div>
                      <div className="mt-4 flex flex-1 flex-col">
                        <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">Tiket {r.tier === 'premium' ? 'Premium' : 'Basic'}</p>
                        <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-ink line-clamp-2"><span className="link-underline">{ev.title}</span></h3>
                        <p className="mt-2 text-[13px] text-ink-3">{fmtDate(ev.start_time, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {fmtTime(ev.start_time)} WIB</p>
                        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                          {left ? <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent-ink"><Clock size={14} />{left}</span> : <span className="text-[13px] text-ink-3">Materi & rekaman</span>}
                          <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink">Buka<ArrowUpRight size={15} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </Container>
    </>
  );
}
