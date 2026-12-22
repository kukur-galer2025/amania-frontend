"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarX2, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { DateBlock, EventPhaseBadge, EventPrice, type EventLike } from '@/app/components/ui/cards';
import { Button, Container, PageHeader, Skeleton } from '@/app/components/ui/primitives';
import { cx, eventPhase, fmtDate, fmtTime, parseDate } from '@/app/components/ui/format';

type Ev = EventLike & { id: number };

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b);

export default function CalendarClient() {
  const [events, setEvents] = useState<Ev[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [cursor, setCursor] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1); });
  const [selected, setSelected] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/events');
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) {
          const list: Ev[] = (json.data || []).filter((e: Ev) => parseDate(e.start_time));
          setEvents(list);
          setStatus('ok');
          // Buka di bulan event terdekat yang akan datang (bila ada).
          // Bila tidak ada, buka di bulan event terakhir agar kalender tidak kosong.
          const dates = list.map((e) => parseDate(e.start_time)!).sort((a, b) => a.getTime() - b.getTime());
          const next = dates.find((d) => d.getTime() >= Date.now() - 86400000);
          const target = next || dates[dates.length - 1];
          if (target) setCursor(new Date(target.getFullYear(), target.getMonth(), 1));
          if (next) setSelected(next);
        } else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  const byDay = useMemo(() => {
    const m = new Map<string, Ev[]>();
    for (const e of events) { const d = parseDate(e.start_time)!; const k = dayKey(d); m.set(k, [...(m.get(k) || []), e]); }
    return m;
  }, [events]);

  const cells = useMemo(() => {
    const y = cursor.getFullYear(); const mo = cursor.getMonth();
    const lead = (new Date(y, mo, 1).getDay() + 6) % 7; // Senin = 0
    const days = new Date(y, mo + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(y, mo, i + 1))] as (Date | null)[];
  }, [cursor]);

  const monthEvents = useMemo(
    () => events
      .filter((e) => { const d = parseDate(e.start_time)!; return d.getFullYear() === cursor.getFullYear() && d.getMonth() === cursor.getMonth(); })
      .sort((a, b) => parseDate(a.start_time)!.getTime() - parseDate(b.start_time)!.getTime()),
    [events, cursor],
  );
  const list = selected ? byDay.get(dayKey(selected)) || [] : monthEvents;

  // Bulan lain yang punya event, untuk lompatan cepat.
  const activeMonths = useMemo(() => {
    const m = new Map<string, { d: Date; n: number }>();
    for (const e of events) { const d = parseDate(e.start_time)!; const k = `${d.getFullYear()}-${d.getMonth()}`; const cur = m.get(k); m.set(k, { d: new Date(d.getFullYear(), d.getMonth(), 1), n: (cur?.n || 0) + 1 }); }
    return [...m.values()].sort((a, b) => b.d.getTime() - a.d.getTime());
  }, [events]);

  const move = (delta: number) => { setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1)); setSelected(null); };
  const today = new Date();
  const goToday = () => { setCursor(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(today); };

  return (
    <>
      <PageHeader
        eyebrow="Kalender"
        title="Agenda webinar & kelas."
        lead="Lihat jadwal per bulan, pilih tanggal untuk melihat detail sesi, lalu daftar langsung dari halaman event."
        crumbs={[{ label: 'Event', href: '/events' }, { label: 'Kalender' }]}
      />

      <Container className="py-10 md:py-14">
        {status === 'loading' ? (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12"><Skeleton className="h-[26rem] rounded-2xl lg:col-span-7" /><div className="space-y-3 lg:col-span-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div></div>
        ) : status === 'error' ? (
          <LoadError title="Kalender belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Kalender */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-serif text-2xl font-semibold text-ink">{MONTHS[cursor.getMonth()]} <span className="text-ink-3">{cursor.getFullYear()}</span></h2>
                  <div className="flex items-center gap-1.5">
                    <Button variant="ghost" size="sm" onClick={goToday}>Hari ini</Button>
                    <button type="button" onClick={() => move(-1)} aria-label="Bulan sebelumnya" className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-2 hover:border-line-strong hover:text-ink"><ChevronLeft size={17} /></button>
                    <button type="button" onClick={() => move(1)} aria-label="Bulan berikutnya" className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-2 hover:border-line-strong hover:text-ink"><ChevronRight size={17} /></button>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-7 text-center text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-3">
                  {DAYS.map((d) => <div key={d} className="pb-3">{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {cells.map((d, i) => {
                    if (!d) return <div key={`x${i}`} />;
                    const evs = byDay.get(dayKey(d)) || [];
                    const isSel = selected && sameDay(d, selected);
                    const isToday = sameDay(d, today);
                    return (
                      <button
                        key={dayKey(d)}
                        type="button"
                        onClick={() => setSelected(isSel ? null : d)}
                        aria-pressed={!!isSel}
                        aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]}${evs.length ? `, ${evs.length} event` : ''}`}
                        className={cx(
                          'relative flex aspect-square flex-col items-center justify-center rounded-xl text-[15px] tabular-nums transition-colors sm:aspect-[5/4]',
                          isSel ? 'bg-ink font-semibold text-paper' : evs.length ? 'bg-accent-soft font-semibold text-accent-ink hover:bg-accent/20' : 'text-ink-2 hover:bg-sunken',
                          isToday && !isSel && 'ring-1 ring-inset ring-ink',
                        )}
                      >
                        {d.getDate()}
                        {evs.length > 0 && (
                          <span className="absolute bottom-1.5 flex gap-0.5 sm:bottom-2">
                            {evs.slice(0, 3).map((e) => <span key={e.id} className={cx('h-1 w-1 rounded-full', isSel ? 'bg-amber-300' : 'bg-accent')} />)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeMonths.length > 0 && (
                <div className="mt-6">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3">Bulan dengan event</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {activeMonths.map(({ d, n }) => {
                      const active = d.getFullYear() === cursor.getFullYear() && d.getMonth() === cursor.getMonth();
                      return (
                        <button key={d.getTime()} type="button" onClick={() => { setCursor(d); setSelected(null); }}
                          className={cx('rounded-full border px-3 py-1.5 text-[13px]', active ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink-2 hover:border-line-strong')}>
                          {MONTHS[d.getMonth()].slice(0, 3)} {d.getFullYear()} <span className="opacity-60">· {n}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Daftar */}
            <div className="lg:col-span-5">
              <div className="flex items-baseline justify-between gap-3 border-b border-line pb-4">
                <h2 className="font-serif text-xl font-semibold text-ink">
                  {selected ? fmtDate(selected, { weekday: 'long', day: 'numeric', month: 'long' }) : `Semua di ${MONTHS[cursor.getMonth()]}`}
                </h2>
                {selected && <button type="button" onClick={() => setSelected(null)} className="shrink-0 text-sm text-ink-3 hover:text-ink">Lihat sebulan</button>}
              </div>

              {list.length === 0 ? (
                <div className="flex flex-col items-center py-14 text-center">
                  <CalendarX2 size={28} className="text-ink-3" strokeWidth={1.6} />
                  <p className="mt-4 font-medium text-ink">Tidak ada event {selected ? 'di tanggal ini' : 'bulan ini'}</p>
                  <p className="mt-1 text-sm text-ink-3">Pilih tanggal bertanda, atau lompat ke bulan lain.</p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {list.map((e) => {
                    const past = eventPhase(e.start_time, e.end_time) === 'past';
                    return (
                    <li key={e.id}>
                      <Link href={`/events/${e.slug}`} className="group flex gap-4 py-5">
                        <DateBlock date={e.start_time} muted={past} />
                        <div className="min-w-0 flex-1">
                          <EventPhaseBadge start={e.start_time} end={e.end_time} />
                          <h3 className={cx('mt-2 font-serif text-[1.08rem] font-semibold leading-snug line-clamp-2', past ? 'text-ink-2' : 'text-ink')}><span className="link-underline">{e.title}</span></h3>
                          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-3">
                            <span className="inline-flex items-center gap-1"><Clock size={13} />{fmtTime(e.start_time)} WIB</span>
                            {e.venue && <span className="inline-flex items-center gap-1"><MapPin size={13} />{e.venue}</span>}
                          </p>
                          {past ? <p className="mt-2 text-[13px] text-ink-3">Arsip · sudah berlangsung</p> : <EventPrice event={e} className="mt-2" />}
                        </div>
                      </Link>
                    </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </Container>
    </>
  );
}
