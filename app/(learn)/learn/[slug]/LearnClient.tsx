"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, ArrowRight, Award, Check, ChevronDown, ChevronLeft, Clock, Download, FileText, GraduationCap,
  ListOrdered, Loader2, Moon, Paperclip, PlayCircle, Sparkles, Sun, Target, Video, X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import ProtectedVideoPlayer from '@/app/components/ProtectedVideoPlayer';
import RichText from '@/app/components/ui/RichText';
import { cx } from '@/app/components/ui/format';
import ExamClient from './ExamClient';
import { DiscussionPanel, MentorPanel, useLessonComments, useLessonMentor } from './LessonPanels';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';

type Lesson = { id: number; title: string; type?: 'video' | 'text' | 'file'; duration_minutes?: number; video_path?: string | null; youtube_url?: string | null; text_content?: string | null; file_name?: string | null; description?: string | null };
type Section = { id: number; title: string; lessons?: Lesson[] };
type CourseLearn = { title: string; sections?: Section[]; completed_lessons?: (number | { id: number })[]; has_exam?: boolean; certificate?: unknown };
type FlatLesson = Lesson & { sectionTitle: string; sectionIndex: number };

const ytId = (url?: string | null) => url?.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/)?.[1] || null;
const tokenParam = () => encodeURIComponent(safeStorage.getItem('token') || '');

const TYPE = {
  video: { icon: PlayCircle, label: 'Video' },
  text: { icon: FileText, label: 'Bacaan' },
  file: { icon: Paperclip, label: 'Berkas' },
} as const;

/* ------------------------------ Daftar isi ------------------------------ */

function Outline({ course, lessons, activeId, done, examOpen, onPick, onExam }: {
  course: CourseLearn; lessons: FlatLesson[]; activeId: number | null; done: Set<number>; examOpen: boolean; onPick: (id: number) => void; onExam: () => void;
}) {
  const sections = course.sections || [];
  const [closed, setClosed] = useState<Set<number>>(new Set());
  const toggle = (id: number) => setClosed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const number = new Map(lessons.map((l, i) => [l.id, i + 1]));

  return (
    <nav aria-label="Daftar materi" className="pb-10">
      {sections.map((s, si) => {
        const ls = s.lessons || [];
        const finished = ls.filter((l) => done.has(l.id)).length;
        const open = !closed.has(s.id);
        return (
          <div key={s.id} className="border-b border-line">
            <button type="button" onClick={() => toggle(s.id)} aria-expanded={open} className="flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-sunken/60">
              <span className="mt-0.5 font-serif text-sm font-semibold text-ink-3">{String(si + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold leading-snug text-ink">{s.title}</span>
                <span className="mt-0.5 block text-[12.5px] text-ink-3">{finished}/{ls.length} selesai</span>
              </span>
              <ChevronDown size={16} className={cx('mt-0.5 shrink-0 text-ink-3 transition-transform', open && 'rotate-180')} />
            </button>
            {open && (
              <ol className="pb-2">
                {ls.map((l) => {
                  const active = !examOpen && l.id === activeId;
                  const isDone = done.has(l.id);
                  const T = TYPE[l.type || 'video'];
                  return (
                    <li key={l.id}>
                      <button type="button" onClick={() => onPick(l.id)} aria-current={active ? 'step' : undefined}
                        className={cx('relative flex w-full items-start gap-3 py-2.5 pl-5 pr-4 text-left transition-colors', active ? 'bg-accent-soft/70' : 'hover:bg-sunken/60')}>
                        {active && <span className="absolute inset-y-1 left-0 w-[3px] rounded-r bg-accent" />}
                        <span className={cx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px]', isDone ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-line-strong text-ink-3')}>
                          {isDone ? <Check size={11} strokeWidth={3} /> : number.get(l.id)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cx('block text-[14px] leading-snug', active ? 'font-semibold text-ink' : 'text-ink-2')}>{l.title}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-3"><T.icon size={12} />{T.label}{!!l.duration_minutes && <> · {l.duration_minutes} mnt</>}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        );
      })}
      {course.has_exam && (
        <button type="button" onClick={onExam} className={cx('mx-4 mt-5 flex w-[calc(100%-2rem)] items-center gap-3 rounded-xl border px-4 py-3.5 text-left', examOpen ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/40')}>
          <GraduationCap size={20} className={examOpen ? 'text-amber-300' : 'text-accent'} />
          <span><span className="block text-sm font-semibold">Ujian akhir</span><span className={cx('text-[12.5px]', examOpen ? 'text-paper/70' : 'text-ink-3')}>{done.size >= lessons.length ? 'Siap dikerjakan' : 'Disarankan setelah semua materi selesai'}</span></span>
        </button>
      )}
    </nav>
  );
}

/* ------------------------------ Isi materi ------------------------------ */

function LessonStage({ lesson, onEnded }: { lesson: FlatLesson; onEnded: () => void }) {
  const type = lesson.type || 'video';
  if (type === 'video') {
    const yt = ytId(lesson.youtube_url);
    return (
      <div className="bg-black">
        <div className="mx-auto aspect-video max-h-[calc(100vh-10rem)] w-full max-w-[calc((100vh-10rem)*16/9)]">
          {lesson.video_path ? (
            <ProtectedVideoPlayer type="lesson" id={lesson.id} onEnded={onEnded} />
          ) : yt ? (
            <iframe key={yt} title={lesson.title} src={`https://www.youtube.com/embed/${yt}?rel=0&modestbranding=1&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`} referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen className="h-full w-full" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-white/60"><Video size={36} /><p className="text-sm">Video belum tersedia</p></div>
          )}
        </div>
      </div>
    );
  }
  if (type === 'text') {
    return (
      <div className="border-b border-line">
        <article className="mx-auto max-w-3xl px-5 py-10 sm:px-8 md:py-14">
          {lesson.text_content ? <RichText html={lesson.text_content} quill /> : <p className="italic text-ink-3">Konten bacaan belum tersedia.</p>}
        </article>
      </div>
    );
  }
  return (
    <div className="border-b border-line bg-sunken/50">
      <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-amber-300"><Paperclip size={28} /></span>
        <p className="mt-5 font-serif text-2xl font-semibold text-ink">Berkas materi</p>
        <p className="mt-1.5 break-all text-sm text-ink-3">{lesson.file_name || 'Lampiran pelajaran'}</p>
        <a href={`${API_URL}/courses/lessons/${lesson.id}/download?token=${tokenParam()}`} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-6 text-sm font-semibold text-paper hover:bg-ink/90"><Download size={16} />Unduh berkas</a>
      </div>
    </div>
  );
}

/* -------------------------------- Halaman ------------------------------- */

export default function LearnClient() {
  const { slug } = useParams<{ slug: string }>();
  const [course, setCourse] = useState<CourseLearn | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'forbidden' | 'missing' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [examOpen, setExamOpen] = useState(false);
  const [tab, setTab] = useState<'ringkasan' | 'diskusi' | 'mentor'>('ringkasan');
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [marking, setMarking] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const saved = safeStorage.getItem('theme');
    setIsDark(saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches);
  }, []);
  useEffect(() => { document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'; }, [isDark]);
  const toggleTheme = () => setIsDark((d) => { safeStorage.setItem('theme', d ? 'light' : 'dark'); return !d; });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/my-courses/${slug}/learn`);
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && json.success) {
          const data: CourseLearn = json.data;
          const completed = new Set<number>((data.completed_lessons || []).map((l) => (typeof l === 'number' ? l : l.id)));
          const all = (data.sections || []).flatMap((s) => s.lessons || []);
          setCourse(data);
          setDone(completed);
          setActiveId(all.find((l) => !completed.has(l.id))?.id ?? all[0]?.id ?? null);
          setStatus('ok');
        } else setStatus(res.status === 403 ? 'forbidden' : res.status === 404 ? 'missing' : 'error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, reload]);

  const lessons = useMemo<FlatLesson[]>(() => (course?.sections || []).flatMap((s, si) => (s.lessons || []).map((l) => ({ ...l, sectionTitle: s.title, sectionIndex: si }))), [course]);
  const idx = lessons.findIndex((l) => l.id === activeId);
  const lesson = idx >= 0 ? lessons[idx] : null;
  const progress = lessons.length ? Math.round((done.size / lessons.length) * 100) : 0;

  const comments = useLessonComments(examOpen ? null : activeId);
  const mentor = useLessonMentor(examOpen ? null : activeId);

  const go = (id: number) => { setActiveId(id); setExamOpen(false); setTab('ringkasan'); setDrawer(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const openExam = () => { setExamOpen(true); setDrawer(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const markDone = async () => {
    if (!activeId || done.has(activeId)) return;
    setMarking(true);
    try {
      const res = await apiFetch(`/my-courses/${slug}/progress`, { method: 'POST', body: JSON.stringify({ lesson_id: activeId }) });
      const json = await res.json();
      if (res.ok && json.success) { setDone((s) => new Set(s).add(activeId)); toast.success('Materi ditandai selesai.'); }
      else toast.error(json.message || 'Gagal memperbarui progres.');
    } catch {
      toast.error('Gagal memperbarui progres.');
    } finally {
      setMarking(false);
    }
  };

  const ask = (text: string) => { setTab('mentor'); mentor.send(text); setTimeout(() => document.getElementById('lesson-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); };

  const shell = (children: React.ReactNode) => (
    <div className={cx('amn min-h-screen bg-paper font-sans text-ink antialiased', isDark && 'dark')}>{children}</div>
  );

  if (status !== 'ok' || !course) {
    if (status === 'loading') return shell(<div className="flex min-h-screen items-center justify-center text-ink-3"><Loader2 size={28} className="animate-spin" /></div>);
    const copy = {
      forbidden: ['Anda belum terdaftar di kursus ini', 'Daftar kursus ini terlebih dahulu untuk membuka materinya.'],
      missing: ['Kursus tidak ditemukan', 'Kursus ini mungkin sudah dihapus atau tautannya salah.'],
      error: ['Kursus belum bisa dimuat', 'Periksa koneksi internet Anda, lalu coba lagi.'],
    }[status === 'ok' ? 'error' : status];
    return shell(
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <GraduationCap size={36} className="text-ink-3" />
        <p className="mt-5 font-serif text-2xl font-semibold text-ink">{copy[0]}</p>
        <p className="mt-2 max-w-sm text-[15px] text-ink-2">{copy[1]}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {status === 'error' && <button type="button" onClick={() => { setStatus('loading'); setReload((n) => n + 1); }} className="h-11 rounded-xl bg-ink px-5 text-sm font-semibold text-paper">Coba lagi</button>}
          {status === 'forbidden' && <Link href={`/courses/${slug}`} className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-semibold text-paper">Lihat kursus</Link>}
          <Link href="/my-courses" className="inline-flex h-11 items-center rounded-xl border border-line-strong px-5 text-sm font-semibold text-ink">Kursus saya</Link>
        </div>
      </div>,
    );
  }

  const outline = <Outline course={course} lessons={lessons} activeId={activeId} done={done} examOpen={examOpen} onPick={go} onExam={openExam} />;

  return shell(
    <>
      {/* Bilah atas */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-2 sm:gap-3 sm:px-4">
          <Link href="/my-courses" aria-label="Kembali ke kursus saya" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-sunken hover:text-ink"><ChevronLeft size={20} /></Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold text-ink sm:text-[15px]">{course.title}</p>
            <p className="text-[12px] text-ink-3">{done.size} dari {lessons.length} materi selesai · {progress}%</p>
          </div>
          {!!course.certificate && (
            <a href={`${API_URL}/my-courses/${slug}/certificate?token=${tokenParam()}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-400 px-3 text-[13px] font-semibold text-navy hover:bg-amber-300">
              <Award size={15} /><span className="hidden sm:inline">Sertifikat</span>
            </a>
          )}
          <button type="button" onClick={toggleTheme} aria-label={isDark ? 'Mode terang' : 'Mode gelap'} className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 hover:bg-sunken hover:text-ink">{isDark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button type="button" onClick={() => setOutlineOpen((o) => !o)} aria-label="Tampilkan daftar materi" className="hidden h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink-2 hover:bg-sunken hover:text-ink lg:inline-flex"><ListOrdered size={17} />{outlineOpen ? 'Sembunyikan' : 'Daftar materi'}</button>
          <button type="button" onClick={() => setDrawer(true)} aria-label="Daftar materi" className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 hover:bg-sunken hover:text-ink lg:hidden"><ListOrdered size={19} /></button>
        </div>
        <div className="h-[3px] bg-line"><div className="h-full bg-accent transition-[width] duration-500" style={{ width: `${progress}%` }} /></div>
      </header>

      <div className="flex">
        <main className="min-w-0 flex-1">
          {examOpen ? (
            <ExamClient slug={slug} onPassed={() => setReload((n) => n + 1)} />
          ) : !lesson ? (
            <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center text-ink-3"><GraduationCap size={36} /><p className="mt-3">Materi kursus sedang disiapkan.</p></div>
          ) : (
            <>
              <LessonStage lesson={lesson} onEnded={markDone} />

              <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8 md:py-10">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-accent">Bagian {lesson.sectionIndex + 1} · {lesson.sectionTitle}</p>
                <h1 className="mt-3 font-serif text-[1.75rem] font-semibold leading-tight text-ink md:text-[2.1rem]">{lesson.title}</h1>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-ink-3">
                  <span>Materi {idx + 1} dari {lessons.length}</span>
                  <span>{TYPE[lesson.type || 'video'].label}</span>
                  {!!lesson.duration_minutes && <span className="inline-flex items-center gap-1"><Clock size={13} />{lesson.duration_minutes} menit</span>}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  {done.has(lesson.id) ? (
                    <span className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600/10 px-4 text-sm font-semibold text-emerald-700 dark:text-emerald-400"><Check size={16} strokeWidth={2.5} />Sudah selesai</span>
                  ) : (
                    <button type="button" onClick={markDone} disabled={marking} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-paper hover:bg-ink/90 disabled:opacity-60">{marking ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}Tandai selesai</button>
                  )}
                  {(lesson.type || 'video') === 'video' && <button type="button" onClick={() => ask('Tolong buatkan rangkuman materi dari video pelajaran ini secara detail beserta poin-poin pentingnya.')} disabled={mentor.busy} className="inline-flex h-11 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-medium text-ink hover:border-ink/40 disabled:opacity-50"><Sparkles size={15} className="text-accent" />Rangkum</button>}
                  <button type="button" onClick={() => ask('Tolong berikan saya 1 pertanyaan pilihan ganda yang menantang untuk menguji pemahaman saya tentang materi ini. Jangan beritahu jawabannya dulu. Tunggu saya menjawab.')} disabled={mentor.busy} className="inline-flex h-11 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm font-medium text-ink hover:border-ink/40 disabled:opacity-50"><Target size={15} className="text-accent" />Uji pemahaman</button>
                </div>

                {/* Navigasi materi */}
                <div className="mt-8 grid grid-cols-2 gap-3 border-y border-line py-4">
                  <button type="button" onClick={() => idx > 0 && go(lessons[idx - 1].id)} disabled={idx <= 0} className="group flex min-w-0 items-center gap-3 text-left disabled:opacity-40">
                    <ArrowLeft size={18} className="shrink-0 text-ink-3 group-hover:text-ink" />
                    <span className="min-w-0"><span className="block text-[12px] text-ink-3">Sebelumnya</span><span className="block truncate text-[14px] font-medium text-ink">{idx > 0 ? lessons[idx - 1].title : '—'}</span></span>
                  </button>
                  {idx < lessons.length - 1 ? (
                    <button type="button" onClick={() => go(lessons[idx + 1].id)} className="group flex min-w-0 items-center justify-end gap-3 text-right">
                      <span className="min-w-0"><span className="block text-[12px] text-ink-3">Berikutnya</span><span className="block truncate text-[14px] font-medium text-ink">{lessons[idx + 1].title}</span></span>
                      <ArrowRight size={18} className="shrink-0 text-ink-3 group-hover:text-ink" />
                    </button>
                  ) : course.has_exam ? (
                    <button type="button" onClick={openExam} className="group flex min-w-0 items-center justify-end gap-3 text-right">
                      <span className="min-w-0"><span className="block text-[12px] text-ink-3">Terakhir</span><span className="block truncate text-[14px] font-semibold text-accent">Ujian akhir</span></span>
                      <ArrowRight size={18} className="shrink-0 text-accent" />
                    </button>
                  ) : <span />}
                </div>

                {/* Tab */}
                <div id="lesson-tabs" className="mt-8 flex scroll-mt-20 gap-6 overflow-x-auto border-b border-line">
                  {([['ringkasan', 'Ringkasan'], ['diskusi', `Diskusi${comments.total ? ` (${comments.total})` : ''}`], ['mentor', 'AI Mentor']] as const).map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setTab(k)} className={cx('-mb-px whitespace-nowrap border-b-2 pb-3 text-[15px] font-medium transition-colors', tab === k ? 'border-ink text-ink' : 'border-transparent text-ink-3 hover:text-ink')}>{label}</button>
                  ))}
                </div>
                <div className="py-8">
                  {tab === 'ringkasan' && (lesson.description ? <RichText html={lesson.description} quill /> : <p className="text-ink-3">Belum ada ringkasan untuk materi ini. Gunakan tab AI Mentor untuk meminta rangkuman.</p>)}
                  {tab === 'diskusi' && <DiscussionPanel lessonId={lesson.id} comments={comments.comments} refresh={comments.refresh} />}
                  {tab === 'mentor' && <MentorPanel mentor={mentor} />}
                </div>
              </div>
            </>
          )}
        </main>

        {/* Daftar materi (desktop) */}
        {outlineOpen && (
          <aside className="sticky top-[calc(3.5rem+3px)] hidden h-[calc(100vh-3.5rem-3px)] w-[340px] shrink-0 overflow-y-auto border-l border-line bg-surface lg:block xl:w-[380px]">
            <p className="px-5 pb-2 pt-5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3">Daftar materi</p>
            {outline}
          </aside>
        )}
      </div>

      {/* Daftar materi (ponsel/tablet) */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/50 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-[88vw] max-w-sm flex-col bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div><p className="font-semibold text-ink">Daftar materi</p><p className="text-[12.5px] text-ink-3">{done.size}/{lessons.length} selesai</p></div>
              <button type="button" onClick={() => setDrawer(false)} aria-label="Tutup" className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-2 hover:bg-sunken"><X size={19} /></button>
            </div>
            <div className="flex-1 overflow-y-auto">{outline}</div>
          </aside>
        </div>
      )}
    </>,
  );
}
