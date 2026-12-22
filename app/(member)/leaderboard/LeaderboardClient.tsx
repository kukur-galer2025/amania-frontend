"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, ChevronLeft, ChevronRight, GraduationCap, Package, Trophy } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { LoadError } from '@/app/components/AuthGate';
import { ButtonLink, Chips, Container, EmptyState, PageHeader, Skeleton, Tabs } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cx } from '@/app/components/ui/format';

type Leader = { id: number; name: string; avatar?: string | null; registrations_count?: number; e_products_count?: number; courses_count?: number };
type Period = 'all' | 'month' | 'week';
type Category = 'all' | 'event' | 'eproduct' | 'course';

const PER_PAGE = 10;
const PERIODS = [{ value: 'all' as Period, label: 'Sepanjang masa' }, { value: 'month' as Period, label: 'Bulan ini' }, { value: 'week' as Period, label: 'Minggu ini' }];
const CATEGORIES = [
  { value: 'all' as Category, label: 'Semua aktivitas' },
  { value: 'event' as Category, label: 'Event' },
  { value: 'eproduct' as Category, label: 'E-Produk' },
  { value: 'course' as Category, label: 'Kursus' },
];

const score = (l: Leader, c: Category) =>
  c === 'event' ? l.registrations_count || 0
  : c === 'eproduct' ? l.e_products_count || 0
  : c === 'course' ? l.courses_count || 0
  : (l.registrations_count || 0) + (l.e_products_count || 0) + (l.courses_count || 0);

function Breakdown({ l, className }: { l: Leader; className?: string }) {
  return (
    <span className={cx('flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-3', className)}>
      <span className="inline-flex items-center gap-1" title="Event diikuti"><CalendarCheck size={13} />{l.registrations_count || 0}</span>
      <span className="inline-flex items-center gap-1" title="E-produk dimiliki"><Package size={13} />{l.e_products_count || 0}</span>
      <span className="inline-flex items-center gap-1" title="Kursus diikuti"><GraduationCap size={13} />{l.courses_count || 0}</span>
    </span>
  );
}

const MEDAL = ['text-amber-500', 'text-slate-400', 'text-orange-600'];

export default function LeaderboardClient() {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [period, setPeriod] = useState<Period>('all');
  const [category, setCategory] = useState<Category>('all');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [me, setMe] = useState<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setMe(JSON.parse(safeStorage.getItem('user') || 'null')?.id ?? null); } catch { /* abaikan */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/leaderboard?filter=${period}&category=${category}`);
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) { setLeaders(json.data || []); setStatus('ok'); } else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [period, category, reload]);

  const ranked = useMemo(
    () => leaders.map((l) => ({ ...l, score: score(l, category) })).filter((l) => l.score > 0).sort((a, b) => b.score - a.score),
    [leaders, category],
  );
  const podium = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  const pages = Math.max(1, Math.ceil(rest.length / PER_PAGE));
  const pageRows = rest.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const myRank = me ? ranked.findIndex((l) => l.id === me) : -1;

  const switchTo = (fn: () => void) => { setStatus('loading'); setPage(1); fn(); };
  const unit = category === 'event' ? 'event' : category === 'eproduct' ? 'produk' : category === 'course' ? 'kursus' : 'poin';

  return (
    <>
      <PageHeader
        eyebrow="Papan Peringkat"
        title="Pembelajar paling aktif di Amania."
        lead="Satu poin untuk setiap event yang diikuti, e-produk yang dimiliki, dan kursus yang diambil. Terus belajar, dan nama Anda bisa muncul di sini."
        crumbs={[{ label: 'Papan Peringkat' }]}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <Chips items={CATEGORIES} value={category} onChange={(v) => switchTo(() => setCategory(v))} />
          <Tabs items={PERIODS} value={period} onChange={(v) => switchTo(() => setPeriod(v))} />
        </div>
      </PageHeader>

      <Container size="narrow" className="py-12 md:py-16">
        {status === 'loading' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}</div>
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : status === 'error' ? (
          <LoadError title="Peringkat belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : ranked.length === 0 ? (
          <EmptyState icon={Trophy} title="Belum ada peringkat" description="Belum ada aktivitas pada periode ini. Jadilah yang pertama!" action={<ButtonLink href="/events">Ikuti event</ButtonLink>} />
        ) : (
          <>
            {myRank >= 0 && (
              <p className="mb-8 rounded-xl border border-accent/30 bg-accent-soft px-5 py-3 text-[14.5px] text-accent-ink">
                Anda berada di <strong>peringkat {myRank + 1}</strong> dari {ranked.length} pembelajar. 🎉
              </p>
            )}

            {/* Podium */}
            <ol className="grid grid-cols-3 items-end gap-3 sm:gap-5">
              {[podium[1], podium[0], podium[2]].map((l, slot) => {
                if (!l) return <li key={slot} />;
                const rank = ranked.indexOf(l);
                const first = rank === 0;
                return (
                  <li key={l.id} className={cx('flex flex-col items-center rounded-2xl border border-line px-2 pb-5 text-center sm:px-4', first ? 'bg-navy pt-8 text-white sm:pt-10' : 'bg-surface pt-6', l.id === me && 'ring-2 ring-accent')}>
                    <Trophy size={first ? 26 : 20} className={MEDAL[rank]} />
                    <img src={avatarUrl(l)} onError={avatarFallback(l.name)} alt="" className={cx('mt-3 rounded-full object-cover ring-2', first ? 'h-16 w-16 ring-amber-300 sm:h-20 sm:w-20' : 'h-12 w-12 ring-line sm:h-14 sm:w-14')} />
                    <p className={cx('mt-3 w-full break-words font-serif font-semibold leading-snug line-clamp-2', first ? 'text-[15px] text-white sm:text-lg' : 'text-[13px] text-ink sm:text-base')}>{l.name}</p>
                    <p className={cx('mt-1 font-serif text-2xl font-semibold tabular-nums', first ? 'text-amber-300' : 'text-ink')}>{l.score}</p>
                    <p className={cx('text-[11px] uppercase tracking-[0.14em]', first ? 'text-white/60' : 'text-ink-3')}>{unit}</p>
                    <Breakdown l={l} className={cx('mt-3 hidden justify-center sm:flex', first && '!text-white/70')} />
                  </li>
                );
              })}
            </ol>

            {/* Daftar */}
            {rest.length > 0 && (
              <ol className="mt-10 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {pageRows.map((l) => {
                  const rank = ranked.indexOf(l) + 1;
                  return (
                    <li key={l.id} className={cx('flex items-center gap-4 px-4 py-3.5 sm:px-5', l.id === me && 'bg-accent-soft')}>
                      <span className="w-7 text-center font-serif text-lg font-semibold tabular-nums text-ink-3">{rank}</span>
                      <img src={avatarUrl(l)} onError={avatarFallback(l.name)} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">{l.name}{l.id === me && <span className="ml-2 text-[12px] font-semibold text-accent-ink">Anda</span>}</p>
                        <Breakdown l={l} className="mt-0.5" />
                      </div>
                      <span className="text-right"><span className="font-serif text-xl font-semibold tabular-nums text-ink">{l.score}</span><span className="ml-1 text-[12px] text-ink-3">{unit}</span></span>
                    </li>
                  );
                })}
              </ol>
            )}

            {pages > 1 && (
              <div className="mt-6 flex items-center justify-between text-sm text-ink-2">
                <button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 disabled:opacity-40"><ChevronLeft size={16} />Sebelumnya</button>
                <span>Halaman {page} dari {pages}</span>
                <button type="button" disabled={page === pages} onClick={() => setPage((p) => p + 1)} className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 disabled:opacity-40">Berikutnya<ChevronRight size={16} /></button>
              </div>
            )}

            <p className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] text-ink-3">
              <span className="inline-flex items-center gap-1.5"><CalendarCheck size={13} />Event diikuti</span>
              <span className="inline-flex items-center gap-1.5"><Package size={13} />E-produk dimiliki</span>
              <span className="inline-flex items-center gap-1.5"><GraduationCap size={13} />Kursus diambil</span>
            </p>
          </>
        )}
      </Container>
    </>
  );
}
