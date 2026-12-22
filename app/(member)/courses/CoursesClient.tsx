"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { Award, GraduationCap, ListChecks, PlayCircle } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import AdSlot, { IN_FEED_AFTER, InFeedAd } from '@/app/components/ads/AdSlot';
import { LoadError } from '@/app/components/AuthGate';
import { CourseCard, type CourseLike } from '@/app/components/ui/cards';
import {
  Button, CardGridSkeleton, Chips, Container, EmptyState, Eyebrow, PageHeader, SearchField, Stat, Tabs,
} from '@/app/components/ui/primitives';
import { durationLabel, fuzzyScore, stripHtml } from '@/app/components/ui/format';

type Course = CourseLike & { course_category_id?: number | string; popularity_score?: number };
type Category = { id: number | string; name: string };
type Level = 'all' | 'beginner' | 'intermediate' | 'advanced';

export default function CoursesClient() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [level, setLevel] = useState<Level>('all');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setError(false);
        const [cr, kr] = await Promise.all([apiFetch('/courses'), apiFetch('/course-categories')]);
        const cj = await cr.json();
        const kj = await kr.json().catch(() => null);
        if (cancelled) return;
        if (!cr.ok || !cj.success) throw new Error();
        setCourses(cj.data || []);
        if (kr.ok && kj?.success) setCategories(kj.data || []);
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  const totals = useMemo(() => {
    const list = courses || [];
    return {
      count: list.length,
      lessons: list.reduce((n, c) => n + Number(c.lessons_count || 0), 0),
      minutes: list.reduce((n, c) => n + Number(c.total_duration || 0), 0),
    };
  }, [courses]);

  // Hanya tampilkan kategori yang punya kursus.
  const categoryItems = useMemo(() => {
    const counts = new Map<string, number>();
    (courses || []).forEach((c) => { const k = String(c.course_category_id ?? ''); counts.set(k, (counts.get(k) || 0) + 1); });
    return [
      { value: 'all', label: 'Semua', count: courses?.length },
      ...categories.filter((c) => counts.get(String(c.id))).map((c) => ({ value: String(c.id), label: c.name, count: counts.get(String(c.id)) })),
    ];
  }, [categories, courses]);

  const list = useMemo(() => {
    const q = query.trim();
    // Tahan salah ketik; urutan: relevansi saat mencari, selain itu kursus terpopuler lebih dulu.
    const scored = (courses || [])
      .filter((c) => (category === 'all' || String(c.course_category_id) === category) && (level === 'all' || c.level === level))
      .map((c) => ({ c, s: q ? fuzzyScore(q, [[c.title, 3], [c.category?.name, 2], [c.instructor?.name, 1.2], [stripHtml(c.description, 600), 0.6]]) : 0 }))
      .filter(({ s }) => !q || s > 0);
    scored.sort((a, b) => (q ? b.s - a.s : Number(b.c.popularity_score || 0) - Number(a.c.popularity_score || 0)));
    return scored.map(({ c }) => c);
  }, [courses, query, category, level]);

  const filtered = query || category !== 'all' || level !== 'all';
  const reset = () => { setQuery(''); setCategory('all'); setLevel('all'); };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Kursus' }]}
        eyebrow="Kursus online"
        title="Belajar mandiri, sesuai ritme Anda"
        lead="Video terstruktur per bab, kuis untuk menguji pemahaman, dan sertifikat penyelesaian. Akses kapan saja dari perangkat apa pun."
        aside={
          <div className="flex gap-10 lg:border-l lg:border-line lg:pl-10">
            <Stat value={courses ? totals.count : '–'} label="Kursus" />
            <Stat value={courses ? totals.lessons : '–'} label="Materi video" />
            <Stat value={courses ? durationLabel(totals.minutes) || '0' : '–'} label="Total durasi" />
          </div>
        }
      />

      <div className="sticky top-[var(--header-h)] z-30 border-b border-line bg-paper/95 backdrop-blur-md">
        <Container className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
          <Chips items={categoryItems} value={category} onChange={setCategory} />
          <SearchField value={query} onChange={setQuery} placeholder="Cari kursus atau instruktur…" className="lg:w-72" />
        </Container>
        <Container className="border-t border-line pt-3">
          <Tabs<Level>
            value={level}
            onChange={setLevel}
            items={[
              { value: 'all', label: 'Semua level' },
              { value: 'beginner', label: 'Pemula' },
              { value: 'intermediate', label: 'Menengah' },
              { value: 'advanced', label: 'Lanjutan' },
            ]}
          />
        </Container>
      </div>

      <Container className="py-10 md:py-14">
        {error ? (
          <LoadError title="Daftar kursus belum bisa dimuat" onRetry={() => setReload((n) => n + 1)} />
        ) : courses === null ? (
          <CardGridSkeleton count={6} ratio="aspect-video" />
        ) : list.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title={filtered ? 'Tidak ada kursus yang cocok' : 'Kursus segera hadir'}
            description={filtered ? 'Coba ubah kategori, level, atau kata kunci pencarian.' : 'Materi kursus sedang disiapkan oleh tim Amania.'}
            action={filtered ? <Button variant="outline" onClick={reset}>Atur ulang filter</Button> : undefined}
          />
        ) : (
          <>
            <p className="mb-6 text-sm text-ink-3">Menampilkan <strong className="font-semibold text-ink">{list.length}</strong> kursus</p>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((c, i) => (
                <React.Fragment key={c.slug}>
                  <CourseCard course={c} />
                  {i === IN_FEED_AFTER.grid3 - 1 && list.length > IN_FEED_AFTER.grid3 && <InFeedAd slot="kursus_daftar" />}
                </React.Fragment>
              ))}
            </div>
            {list.length <= IN_FEED_AFTER.grid3 && <AdSlot slot="kursus_daftar" className="mt-14 border-t border-line pt-8" />}
          </>
        )}

      </Container>

      {/* Cara belajar */}
      <section className="border-t border-line bg-surface py-16 md:py-20">
        <Container>
          <Eyebrow>Cara belajar</Eyebrow>
          <h2 className="mt-4 max-w-xl font-serif text-3xl font-semibold leading-tight text-ink">Tiga langkah sampai sertifikat.</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3 grid-cols-1">
            {[
              { icon: PlayCircle, title: 'Tonton per bab', body: 'Materi video pendek yang tersusun dari dasar hingga praktik. Progres tersimpan otomatis.' },
              { icon: ListChecks, title: 'Kerjakan kuis & ujian', body: 'Uji pemahaman Anda di akhir bab. Diskusikan materi yang belum jelas dengan mentor.' },
              { icon: Award, title: 'Unduh sertifikat', body: 'Selesaikan seluruh materi untuk mendapatkan sertifikat penyelesaian dari Amania.' },
            ].map((s, i) => (
              <li key={s.title} className="border-t-2 border-ink pt-6">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-4xl font-semibold text-accent tabular-nums">0{i + 1}</span>
                  <s.icon size={22} className="text-ink-3" />
                </div>
                <p className="mt-4 font-serif text-xl font-semibold text-ink">{s.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  );
}
