"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Award, Bot, FileQuestion, Loader2, RefreshCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

import { apiFetch } from '@/app/utils/api';
import { cx } from '@/app/components/ui/format';

type Question = { id: number; question_text: string; option_a: string; option_b: string; option_c: string; option_d: string };
type Exam = { title: string; description?: string | null; passing_score: number; questions: Question[] };
type Attempt = { score: number; is_passed: boolean; passing_score?: number; ai_feedback?: string | null; certificate_created?: boolean };

const OPTS = ['A', 'B', 'C', 'D'] as const;
const optText = (q: Question, o: (typeof OPTS)[number]) => ({ A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d })[o];

export default function ExamClient({ slug, onPassed }: { slug: string; onPassed: () => void }) {
  const [loading, setLoading] = useState(true);
  const [exam, setExam] = useState<Exam | null>(null);
  const [last, setLast] = useState<Attempt | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Attempt | null>(null);
  const [confirmPartial, setConfirmPartial] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/my-courses/${slug}/exam`);
      const json = await res.json();
      if (res.ok && json.success) { setExam(json.data); setLast(json.last_attempt || null); }
    } catch {
      toast.error('Gagal memuat ujian.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => { load(); }, [load]);

  const total = exam?.questions.length || 0;
  const answered = Object.keys(answers).length;

  const submit = async () => {
    if (!exam) return;
    if (answered < total && !confirmPartial) { setConfirmPartial(true); return; }
    setSubmitting(true);
    try {
      const res = await apiFetch(`/my-courses/${slug}/exam/submit`, { method: 'POST', body: JSON.stringify({ answers }) });
      const json = await res.json();
      if (res.ok && json.success) {
        setResult(json.data);
        if (json.data.is_passed) {
          confetti({ particleCount: 110, spread: 70, origin: { y: 0.55 }, colors: ['#0f1b3d', '#f59e0b', '#fbbf24', '#ffffff'] });
          if (json.data.certificate_created) { toast.success('Sertifikat kelulusan sudah dibuat!'); onPassed(); }
        }
      } else {
        toast.error(json.message || 'Gagal mengirim jawaban.');
      }
    } catch {
      toast.error('Terjadi kesalahan koneksi.');
    } finally {
      setSubmitting(false);
      setConfirmPartial(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (loading) return <div className="flex justify-center py-24 text-ink-3"><Loader2 size={28} className="animate-spin" /></div>;

  if (!exam) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <FileQuestion size={36} className="mx-auto text-ink-3" />
        <p className="mt-4 font-serif text-2xl font-semibold text-ink">Ujian belum tersedia</p>
        <p className="mt-2 text-[15px] text-ink-2">Instruktur belum menyiapkan ujian akhir untuk kursus ini.</p>
      </div>
    );
  }

  if (result) {
    const pass = result.passing_score ?? exam.passing_score;
    return (
      <div className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
        <div className={cx('rounded-2xl p-8 text-center sm:p-10', result.is_passed ? 'bg-navy text-white' : 'border border-line bg-surface')}>
          <p className={cx('text-[11.5px] font-semibold uppercase tracking-[0.18em]', result.is_passed ? 'text-amber-300' : 'text-ink-3')}>Hasil ujian akhir</p>
          <p className={cx('mt-5 font-serif text-7xl font-semibold tabular-nums', !result.is_passed && 'text-ink')}>{result.score}</p>
          <p className={cx('mt-2 text-sm', result.is_passed ? 'text-white/70' : 'text-ink-3')}>Nilai minimum lulus {pass}</p>
          <p className={cx('mt-6 font-serif text-2xl font-semibold', result.is_passed ? '' : 'text-ink')}>{result.is_passed ? 'Selamat, Anda lulus!' : 'Belum lulus kali ini'}</p>
          {result.is_passed && <p className="mt-2 inline-flex items-center gap-2 text-[14px] text-white/75"><Award size={16} className="text-amber-300" />Sertifikat tersedia di bagian atas ruang belajar.</p>}
        </div>

        {result.ai_feedback && (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <p className="flex items-center gap-2.5 text-sm font-semibold text-ink"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent"><Bot size={16} /></span>Evaluasi AI Mentor</p>
            <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-2">
              {result.ai_feedback.split('\n').filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
        )}

        <div className="mt-8 flex justify-center">
          {!result.is_passed
            ? <button type="button" onClick={() => { setResult(null); setAnswers({}); }} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-6 text-sm font-semibold text-paper hover:bg-ink/90"><RefreshCcw size={16} />Coba lagi</button>
            : <button type="button" onClick={() => setResult(null)} className="text-sm font-medium text-ink-2 hover:text-ink">Lihat soal</button>}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-accent">Ujian akhir</p>
      <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">{exam.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{exam.description || 'Jawab seluruh soal untuk menyelesaikan kursus dan memperoleh sertifikat.'}</p>
      <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div><dt className="inline text-ink-3">Soal </dt><dd className="inline font-semibold text-ink">{total}</dd></div>
        <div><dt className="inline text-ink-3">Nilai lulus </dt><dd className="inline font-semibold text-ink">{exam.passing_score}</dd></div>
        {last && <div><dt className="inline text-ink-3">Percobaan terakhir </dt><dd className="inline font-semibold text-ink">{last.score} · {last.is_passed ? 'Lulus' : 'Belum lulus'}</dd> <button type="button" onClick={() => setResult(last)} className="ml-1 text-accent underline-offset-2 hover:underline">detail</button></div>}
      </dl>

      <ol className="mt-10 space-y-5">
        {exam.questions.map((q, i) => (
          <li key={q.id} className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
            <p className="flex gap-3 text-[16px] font-medium leading-relaxed text-ink"><span className="font-serif text-lg font-semibold text-ink-3">{i + 1}.</span>{q.question_text}</p>
            <div className="mt-5 grid gap-2.5">
              {OPTS.map((o) => {
                const sel = answers[q.id] === o;
                return (
                  <button key={o} type="button" onClick={() => setAnswers((a) => ({ ...a, [q.id]: o }))} aria-pressed={sel}
                    className={cx('flex items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-colors', sel ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink/40')}>
                    <span className={cx('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold', sel ? 'bg-amber-400 text-navy' : 'border border-line-strong text-ink-3')}>{o}</span>
                    <span className={cx('text-[15px] leading-relaxed', !sel && 'text-ink-2')}>{optText(q, o)}</span>
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      <div className="sticky bottom-0 -mx-5 mt-8 border-t border-line bg-paper/95 px-5 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-ink-2"><span className="font-semibold text-ink">{answered}</span> dari {total} soal terjawab</p>
            {confirmPartial && <p className="text-[13px] text-rose-600">{total - answered} soal belum dijawab. Tekan lagi untuk tetap mengumpulkan.</p>}
          </div>
          <button type="button" onClick={submit} disabled={submitting} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-6 text-sm font-semibold text-paper hover:bg-ink/90 disabled:opacity-60">
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}Kumpulkan jawaban
          </button>
        </div>
      </div>
    </div>
  );
}
