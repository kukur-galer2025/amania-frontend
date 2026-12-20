"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Clock, Download, Lock } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { Cover, EventDateArt } from '@/app/components/ui/cards';
import { ButtonLink, CardGridSkeleton, Container, EmptyState, PageHeader, SearchField, Stat, Tabs, buttonClass } from '@/app/components/ui/primitives';
import { eventPhase, fmtDate, parseDate } from '@/app/components/ui/format';

type Reg = {
  id: number; status: string; tier: string; name?: string; created_at: string;
  event?: { slug: string; title: string; image?: string | null; start_time?: string; end_time?: string | null; venue?: string | null; certificate_link?: string | null; certificate_tier?: string | null } | null;
};
type Kind = 'ready' | 'locked' | 'waiting';
type Filter = 'all' | Kind;

const kindOf = (r: Reg): Kind =>
  r.event?.certificate_tier === 'premium' && r.tier === 'free' ? 'locked' : r.event?.certificate_link ? 'ready' : 'waiting';

export default function CertificatesClient() {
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
        if (res.ok && json.success) {
          const list: Reg[] = (json.data || []).filter((r: Reg) => r.status === 'verified' && r.event);
          setRegs(list.sort((a, b) => (parseDate(b.event?.start_time)?.getTime() || 0) - (parseDate(a.event?.start_time)?.getTime() || 0)));
          setStatus('ok');
        } else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  const counts = useMemo(() => ({ ready: regs.filter((r) => kindOf(r) === 'ready').length, locked: regs.filter((r) => kindOf(r) === 'locked').length, waiting: regs.filter((r) => kindOf(r) === 'waiting').length }), [regs]);
  const list = regs.filter((r) => (filter === 'all' || kindOf(r) === filter) && (!search.trim() || r.event!.title.toLowerCase().includes(search.trim().toLowerCase())));

  return (
    <>
      <PageHeader
        eyebrow="Sertifikat"
        title="Sertifikat Anda"
        lead="E-sertifikat dari event yang Anda ikuti. Tautan unduhan muncul setelah panitia menerbitkannya."
        crumbs={[{ label: 'Sertifikat' }]}
        aside={status === 'ok' && regs.length > 0 ? <div className="grid grid-cols-3 gap-6"><Stat value={counts.ready} label="Siap unduh" /><Stat value={counts.waiting} label="Diproses" /><Stat value={counts.locked} label="Terkunci" /></div> : undefined}
      />

      <Container className="py-10 md:py-12">
        {status === 'loading' ? (
          <CardGridSkeleton count={3} />
        ) : status === 'error' ? (
          <LoadError title="Sertifikat belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : regs.length === 0 ? (
          <EmptyState icon={Award} title="Belum ada sertifikat" description="Ikuti event hingga selesai dan isi absensi untuk mendapatkan e-sertifikat pertama Anda." action={<ButtonLink href="/events">Cari event</ButtonLink>} />
        ) : (
          <>
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <Tabs
                items={[
                  { value: 'all' as Filter, label: 'Semua', count: regs.length },
                  { value: 'ready' as Filter, label: 'Siap unduh', count: counts.ready },
                  ...(counts.waiting ? [{ value: 'waiting' as Filter, label: 'Diproses', count: counts.waiting }] : []),
                  ...(counts.locked ? [{ value: 'locked' as Filter, label: 'Terkunci', count: counts.locked }] : []),
                ]}
                value={filter}
                onChange={setFilter}
              />
              <SearchField value={search} onChange={setSearch} placeholder="Cari sertifikat…" className="md:w-72" />
            </div>

            {list.length === 0 ? (
              <p className="py-16 text-center text-[15px] text-ink-2">Tidak ada sertifikat yang cocok.</p>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((r) => {
                  const ev = r.event!;
                  const kind = kindOf(r);
                  const past = eventPhase(ev.start_time, ev.end_time) === 'past';
                  return (
                    <article key={r.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                      {/* "kertas" sertifikat */}
                      <div className="relative">
                        <Cover src={ev.image} title={ev.title} ratio="aspect-[16/10]" fallback={<EventDateArt date={ev.start_time} venue={ev.venue} />} imgClassName={kind === 'locked' ? 'blur-sm grayscale' : ''} />
                        {kind === 'locked' && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy/70 text-center text-white">
                            <Lock size={26} className="text-amber-300" />
                            <p className="mt-2 text-sm font-semibold">Khusus peserta Premium</p>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{fmtDate(ev.start_time, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-ink line-clamp-2">{ev.title}</h3>
                        {r.name && <p className="mt-1 text-[13px] text-ink-3">a.n. {r.name}</p>}
                        <div className="mt-auto pt-5">
                          {kind === 'ready' ? (
                            <a href={ev.certificate_link!} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'md', 'w-full')}><Download size={16} />Unduh sertifikat</a>
                          ) : kind === 'locked' ? (
                            <p className="text-[13px] leading-relaxed text-ink-3">Anda terdaftar dengan tiket Basic. Sertifikat event ini hanya untuk peserta Premium.</p>
                          ) : (
                            <p className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-3"><Clock size={14} className="mt-0.5 shrink-0" />{past ? 'Sertifikat sedang diproses panitia.' : 'Tersedia setelah event selesai.'} <Link href={`/my-events/${ev.slug}`} className="font-medium text-ink hover:underline">Ruang event</Link></p>
                          )}
                        </div>
                      </div>
                    </article>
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
