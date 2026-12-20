"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { GraduationCap, Loader2, PlayCircle, Star } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { Cover } from '@/app/components/ui/cards';
import { Button, ButtonLink, CardGridSkeleton, Container, EmptyState, PageHeader, SearchField, Stat, Tabs } from '@/app/components/ui/primitives';
import { cx } from '@/app/components/ui/format';

type MyCourse = {
  id: number; slug: string; title: string; thumbnail?: string | null; sections_count?: number;
  total_lessons?: number; completed_lessons?: number; user_review?: { rating: number; comment?: string } | null;
  category?: { name?: string } | null;
};
type Filter = 'all' | 'in_progress' | 'not_started' | 'completed';

const progressOf = (c: MyCourse) => (c.total_lessons ? Math.round(((c.completed_lessons || 0) / c.total_lessons) * 100) : 0);
const stateOf = (c: MyCourse): Exclude<Filter, 'all'> => { const p = progressOf(c); return p === 100 ? 'completed' : p > 0 ? 'in_progress' : 'not_started'; };

export default function MyCoursesClient() {
  const [courses, setCourses] = useState<MyCourse[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [rate, setRate] = useState<MyCourse | null>(null);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/my-courses');
      const json = await res.json();
      if (res.ok && json.success) { setCourses(json.data || []); setStatus('ok'); } else setStatus('error');
    } catch {
      setStatus('error');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses
      .filter((c) => (filter === 'all' || stateOf(c) === filter) && (!q || c.title.toLowerCase().includes(q)))
      .sort((a, b) => ({ in_progress: 0, not_started: 1, completed: 2 }[stateOf(a)] - { in_progress: 0, not_started: 1, completed: 2 }[stateOf(b)]));
  }, [courses, filter, search]);

  const counts = { in_progress: courses.filter((c) => stateOf(c) === 'in_progress').length, not_started: courses.filter((c) => stateOf(c) === 'not_started').length, completed: courses.filter((c) => stateOf(c) === 'completed').length };

  const openRate = (c: MyCourse) => { setRate(c); setStars(c.user_review?.rating || 0); setComment(c.user_review?.comment || ''); setHover(0); };
  const submitReview = async () => {
    if (!rate || !stars) { toast.error('Pilih jumlah bintang terlebih dahulu.'); return; }
    setSaving(true);
    try {
      const res = await apiFetch(`/courses/${rate.slug}/reviews`, { method: 'POST', body: JSON.stringify({ rating: stars, comment }) });
      const json = await res.json();
      if (res.ok && json.success) { toast.success('Ulasan tersimpan. Terima kasih!'); setRate(null); load(); }
      else toast.error(json.message || 'Gagal menyimpan ulasan.');
    } catch {
      toast.error('Terjadi kesalahan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Kursus Saya"
        title="Lanjutkan belajar"
        lead="Kursus yang Anda ikuti beserta progresnya. Selesaikan semua materi untuk mendapatkan sertifikat."
        crumbs={[{ label: 'Kursus Saya' }]}
        aside={status === 'ok' && courses.length > 0 ? <div className="grid grid-cols-3 gap-6"><Stat value={courses.length} label="Kursus" /><Stat value={counts.in_progress} label="Berjalan" /><Stat value={counts.completed} label="Selesai" /></div> : undefined}
      />

      <Container className="py-10 md:py-12">
        {status === 'loading' ? (
          <CardGridSkeleton count={3} />
        ) : status === 'error' ? (
          <LoadError title="Kursus belum bisa dimuat" onRetry={() => { setStatus('loading'); load(); }} />
        ) : courses.length === 0 ? (
          <EmptyState icon={GraduationCap} title="Belum ada kursus" description="Pilih kursus gratis atau berbayar dari katalog, lalu progres belajar Anda tersimpan di sini." action={<ButtonLink href="/courses">Jelajahi kursus</ButtonLink>} />
        ) : (
          <>
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <Tabs items={[
                { value: 'all' as Filter, label: 'Semua', count: courses.length },
                { value: 'in_progress' as Filter, label: 'Berjalan', count: counts.in_progress },
                { value: 'not_started' as Filter, label: 'Belum mulai', count: counts.not_started },
                { value: 'completed' as Filter, label: 'Selesai', count: counts.completed },
              ]} value={filter} onChange={setFilter} />
              <SearchField value={search} onChange={setSearch} placeholder="Cari kursus…" className="md:w-72" />
            </div>

            {list.length === 0 ? (
              <p className="py-16 text-center text-[15px] text-ink-2">Tidak ada kursus yang cocok.</p>
            ) : (
              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((c) => {
                  const p = progressOf(c);
                  const st = stateOf(c);
                  return (
                    <article key={c.id} className="group flex flex-col">
                      <Link href={`/learn/${c.slug}`} className="relative block">
                        <Cover src={c.thumbnail} title={c.title} label={c.category?.name || 'Kursus'} ratio="aspect-[16/10]" className="rounded-xl" imgClassName="transition-transform duration-500 group-hover:scale-[1.03]" />
                        <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-navy/0 opacity-0 transition group-hover:bg-navy/40 group-hover:opacity-100"><PlayCircle size={44} className="text-white" /></span>
                      </Link>
                      <div className="mt-4 flex flex-1 flex-col">
                        <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{st === 'completed' ? 'Selesai' : st === 'in_progress' ? 'Sedang dipelajari' : 'Belum dimulai'}</p>
                        <Link href={`/learn/${c.slug}`} className="mt-1.5 font-serif text-lg font-semibold leading-snug text-ink line-clamp-2 hover:underline">{c.title}</Link>
                        <div className="mt-4">
                          <div className="flex justify-between text-[12.5px] text-ink-3"><span>{c.completed_lessons || 0} dari {c.total_lessons || 0} materi</span><span className="font-semibold tabular-nums text-ink">{p}%</span></div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken"><div className={cx('h-full rounded-full', p === 100 ? 'bg-emerald-600' : 'bg-accent')} style={{ width: `${p}%` }} /></div>
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                          <ButtonLink href={`/learn/${c.slug}`} size="sm">{st === 'not_started' ? 'Mulai belajar' : st === 'completed' ? 'Ulas kembali' : 'Lanjutkan'}</ButtonLink>
                          <button type="button" onClick={() => openRate(c)} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2 hover:text-ink">
                            <Star size={14} className={c.user_review ? 'fill-amber-400 text-amber-400' : ''} />{c.user_review ? `${c.user_review.rating}/5` : 'Beri ulasan'}
                          </button>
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

      {rate && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0b1022]/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setRate(null); }}>
          <div className="w-full rounded-t-2xl border border-line bg-surface p-6 sm:max-w-md sm:rounded-2xl">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">Ulasan kursus</p>
            <p className="mt-1 font-serif text-xl font-semibold leading-snug text-ink">{rate.title}</p>
            <div className="mt-5 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} type="button" aria-label={`${s} bintang`} onMouseEnter={() => setHover(s)} onClick={() => setStars(s)} className="p-0.5">
                  <Star size={28} className={s <= (hover || stars) ? 'fill-amber-400 text-amber-400' : 'text-line-strong'} />
                </button>
              ))}
            </div>
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Ceritakan pengalaman belajar Anda (opsional)…" className="mt-4 w-full resize-none rounded-xl border border-line bg-paper px-4 py-3 text-[15px] text-ink outline-none placeholder:text-ink-3 focus:border-accent" />
            <div className="mt-5 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setRate(null)} disabled={saving}>Batal</Button>
              <Button className="flex-1" onClick={submitReview} disabled={!stars || saving}>{saving && <Loader2 size={15} className="animate-spin" />}Simpan ulasan</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
