"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CalendarDays, CalendarX2, MonitorPlay } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import AdSlot, { IN_FEED_AFTER, InFeedAd } from '@/app/components/ads/AdSlot';
import { LoadError } from '@/app/components/AuthGate';
import { EventCard, type EventLike } from '@/app/components/ui/cards';
import {
  Button, ButtonLink, CardGridSkeleton, Container, EmptyState, PageHeader, RuleLabel, SearchField, Stat, Tabs,
} from '@/app/components/ui/primitives';
import { eventPhase, fmtDate, parseDate } from '@/app/components/ui/format';

type Filter = 'upcoming' | 'all' | 'past';
const PAGE = 9;
const ts = (d?: string | null) => parseDate(d)?.getTime() ?? 0;

export default function EventsClient() {
  const params = useSearchParams();
  const [events, setEvents] = useState<EventLike[] | null>(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState(() => params.get('search') || '');
  const [filter, setFilter] = useState<Filter | null>(null); // null = tentukan otomatis
  const [visible, setVisible] = useState(PAGE);

  // Pencarian global mengarah ke /events?search=…
  const paramSearch = params.get('search') || '';
  useEffect(() => {
    // Sinkronkan kolom cari bila parameter URL berubah.
    setQuery(paramSearch);
  }, [paramSearch]);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        setError(false);
        const res = await apiFetch(query.trim() ? `/events?search=${encodeURIComponent(query.trim())}` : '/events');
        if (!res.ok) throw new Error();
        const json = await res.json();
        if (!cancelled && json.success) setEvents(json.data || []);
      } catch {
        if (!cancelled) setError(true);
      }
    }, query ? 350 : 0);
    return () => { cancelled = true; clearTimeout(t); };
  }, [query, reload]);

  const counts = useMemo(() => {
    const list = events || [];
    const upcoming = list.filter((e) => eventPhase(e.start_time, e.end_time) !== 'past').length;
    return { all: list.length, upcoming, past: list.length - upcoming };
  }, [events]);

  // Tanpa jadwal baru → langsung tampilkan semua agar halaman tidak kosong.
  const active: Filter = filter ?? (events && counts.upcoming === 0 ? 'all' : 'upcoming');

  const list = useMemo(() => {
    const src = (events || []).filter((e) => {
      const phase = eventPhase(e.start_time, e.end_time);
      if (active === 'upcoming') return phase !== 'past';
      if (active === 'past') return phase === 'past';
      return true;
    });
    // Akan datang: terdekat dulu. Lainnya: terbaru dulu.
    return src.sort((a, b) => (active === 'upcoming' ? ts(a.start_time) - ts(b.start_time) : ts(b.start_time) - ts(a.start_time)));
  }, [events, active]);

  const groups = useMemo(() => {
    const out: { key: string; label: string; items: EventLike[] }[] = [];
    list.slice(0, visible).forEach((e) => {
      const label = fmtDate(e.start_time, { month: 'long', year: 'numeric' });
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(e);
      else out.push({ key: `${label}-${out.length}`, label, items: [e] });
    });
    return out;
  }, [list, visible]);

  const pick = (f: Filter) => { setFilter(f); setVisible(PAGE); };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Event' }]}
        eyebrow="Agenda Amania"
        title="Webinar & event"
        lead="Sesi live bersama narasumber dari kampus, asosiasi profesi, dan industri. Ikuti gratis, atau pilih Premium untuk e-sertifikat dan rekaman."
        aside={
          <div className="flex gap-10 lg:border-l lg:border-line lg:pl-10">
            <Stat value={events ? counts.all : '–'} label="Total event" />
            <Stat value={events ? counts.upcoming : '–'} label="Akan datang" />
            <Stat value={events ? counts.past : '–'} label="Arsip" />
          </div>
        }
      />

      {/* Bilah filter menempel di bawah header */}
      <div className="sticky top-[var(--header-h)] z-30 border-b border-line bg-paper/95 backdrop-blur-md">
        <Container className="flex flex-col gap-3 pt-4 md:flex-row md:items-end md:justify-between md:gap-8">
          <Tabs<Filter>
            value={active}
            onChange={pick}
            items={[
              { value: 'upcoming', label: 'Akan datang', count: events ? counts.upcoming : undefined },
              { value: 'all', label: 'Semua', count: events ? counts.all : undefined },
              { value: 'past', label: 'Arsip', count: events ? counts.past : undefined },
            ]}
          />
          <SearchField value={query} onChange={(v) => { setQuery(v); setVisible(PAGE); }} placeholder="Cari judul webinar atau topik…" className="mb-3 md:w-80" />
        </Container>
      </div>

      <Container className="py-10 md:py-14">
        {error ? (
          <LoadError title="Agenda belum bisa dimuat" onRetry={() => setReload((n) => n + 1)} />
        ) : events === null ? (
          <CardGridSkeleton ratio="aspect-video" />
        ) : list.length === 0 ? (
          query ? (
            <EmptyState icon={MonitorPlay} title={`Tidak ada event untuk “${query}”`} description="Coba kata kunci lain, misalnya nama topik atau penyelenggara." action={<Button variant="outline" onClick={() => setQuery('')}>Hapus pencarian</Button>} />
          ) : active === 'upcoming' ? (
            <EmptyState
              icon={CalendarX2}
              title="Belum ada jadwal baru"
              description="Agenda berikutnya sedang disiapkan. Sementara itu, lihat arsip webinar — sebagian menyediakan rekaman dan materi narasumber."
              action={<div className="flex flex-wrap justify-center gap-2.5"><Button onClick={() => pick('past')}>Lihat arsip</Button><ButtonLink href="/e-products" variant="outline">Materi webinar</ButtonLink></div>}
            />
          ) : (
            <EmptyState icon={CalendarDays} title="Belum ada event" description="Event yang dipublikasikan akan muncul di sini." />
          )
        ) : (
          <div className="space-y-14">
            {groups.map((g, gi) => (
              <section key={g.key} aria-label={g.label}>
                <RuleLabel className="mb-8">{g.label}</RuleLabel>
                <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((e, i) => (
                    <React.Fragment key={e.slug}>
                      <EventCard event={e} priority={gi === 0 && i < 3} />
                      {gi === 0 && i === IN_FEED_AFTER.grid3 - 1 && g.items.length > IN_FEED_AFTER.grid3 && <InFeedAd slot="event_daftar" />}
                    </React.Fragment>
                  ))}
                </div>
                {gi === 0 && g.items.length <= IN_FEED_AFTER.grid3 && <AdSlot slot="event_daftar" className="mt-14 border-t border-line pt-8" />}
              </section>
            ))}
            {list.length > visible && (
              <div className="flex justify-center">
                <Button variant="outline" size="lg" onClick={() => setVisible((v) => v + PAGE)}>Tampilkan lebih banyak ({list.length - visible} lagi)</Button>
              </div>
            )}
          </div>
        )}

      </Container>
    </>
  );
}
