"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Clock, Download, ExternalLink, FileText, GraduationCap, Loader2, Lock, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { certificateFileName, downloadBlob } from '@/app/utils/download';
import { LoadError } from '@/app/components/AuthGate';
import { Cover, EventDateArt } from '@/app/components/ui/cards';
import { Button, ButtonLink, CardGridSkeleton, Container, EmptyState, PageHeader, SearchField, Stat, Tabs, buttonClass } from '@/app/components/ui/primitives';
import { eventPhase, fmtDate, parseDate } from '@/app/components/ui/format';

type CertStatus = 'ready' | 'waiting' | 'locked' | 'pending';
type Reg = {
  id: number; status: string; tier: string; name?: string; created_at: string;
  certificate_status?: CertStatus; certificate_code?: string | null;
  event?: { slug: string; title: string; image?: string | null; start_time?: string; end_time?: string | null; venue?: string | null; certificate_link?: string | null; certificate_tier?: string | null } | null;
};
type CourseCert = { id: number; code: string; issued_at?: string | null; course: { title: string; slug: string; thumbnail?: string | null } };

type Kind = 'ready' | 'locked' | 'waiting';
type Filter = 'all' | Kind | 'course';

const kindOf = (r: Reg): Kind => {
  if (r.certificate_status === 'ready') return 'ready';
  if (r.certificate_status === 'locked') return 'locked';
  if (r.certificate_status) return 'waiting';
  // API lama (tanpa certificate_status)
  return r.event?.certificate_tier === 'premium' && r.tier === 'free' ? 'locked' : r.event?.certificate_link ? 'ready' : 'waiting';
};

function CodeLine({ code }: { code?: string | null }) {
  if (!code) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-ink-3">
      <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400" />
      <span className="font-mono font-semibold text-ink-2">{code}</span>
      <Link href={`/verifikasi/?kode=${encodeURIComponent(code)}`} className="font-medium text-ink underline-offset-2 hover:underline">Cek keaslian</Link>
    </p>
  );
}

export default function CertificatesClient() {
  const [regs, setRegs] = useState<Reg[]>([]);
  const [courses, setCourses] = useState<CourseCert[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [res, courseRes] = await Promise.all([apiFetch('/my-registrations'), apiFetch('/my-certificates/courses').catch(() => null)]);
        const json = await res.json();
        const courseJson = courseRes && courseRes.ok ? await courseRes.json().catch(() => null) : null;
        if (cancelled) return;
        if (res.ok && json.success) {
          const list: Reg[] = (json.data || []).filter((r: Reg) => r.status === 'verified' && r.event);
          setRegs(list.sort((a, b) => (parseDate(b.event?.start_time)?.getTime() || 0) - (parseDate(a.event?.start_time)?.getTime() || 0)));
          setCourses(courseJson?.success ? courseJson.data || [] : []);
          setStatus('ok');
        } else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  const counts = useMemo(() => ({
    ready: regs.filter((r) => kindOf(r) === 'ready').length,
    locked: regs.filter((r) => kindOf(r) === 'locked').length,
    waiting: regs.filter((r) => kindOf(r) === 'waiting').length,
  }), [regs]);

  const q = search.trim().toLowerCase();
  const eventList = filter === 'course' ? [] : regs.filter((r) => (filter === 'all' || kindOf(r) === filter) && (!q || r.event!.title.toLowerCase().includes(q)));
  const courseList = filter === 'all' || filter === 'course' ? courses.filter((c) => !q || c.course.title.toLowerCase().includes(q)) : [];
  const total = regs.length + courses.length;

  const downloadEvent = async (r: Reg) => {
    if (busy || !r.event) return;
    setBusy(`e${r.id}`);
    const tid = toast.loading('Menyiapkan sertifikat…');
    try {
      await downloadBlob(`/my-events/${r.event.slug}/certificate`, certificateFileName(r.event.title), 'Gagal mengunduh sertifikat.');
      toast.success('Sertifikat diunduh.', { id: tid });
      if (!r.certificate_code) {
        const res = await apiFetch('/my-registrations');
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) {
          const fresh = (json.data || []).find((x: Reg) => x.id === r.id);
          if (fresh) setRegs((list) => list.map((x) => (x.id === r.id ? { ...x, certificate_code: fresh.certificate_code } : x)));
        }
      }
    } catch (e) {
      toast.error((e as Error).message, { id: tid });
    } finally {
      setBusy(null);
    }
  };

  const downloadCourse = async (c: CourseCert) => {
    if (busy) return;
    setBusy(`c${c.id}`);
    const tid = toast.loading('Menyiapkan sertifikat…');
    try {
      await downloadBlob(`/my-courses/${c.course.slug}/certificate`, certificateFileName(c.course.title), 'Gagal mengunduh sertifikat.');
      toast.success('Sertifikat diunduh.', { id: tid });
    } catch (e) {
      toast.error((e as Error).message, { id: tid });
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Sertifikat"
        title="Sertifikat Anda"
        lead="Sertifikat terbit otomatis setelah event selesai atau kursus tuntas. Setiap sertifikat punya nomor dan QR yang bisa dicek keasliannya."
        crumbs={[{ label: 'Sertifikat' }]}
        aside={status === 'ok' && total > 0 ? <div className="grid grid-cols-3 gap-6"><Stat value={counts.ready + courses.length} label="Siap unduh" /><Stat value={counts.waiting} label="Menunggu" /><Stat value={counts.locked} label="Terkunci" /></div> : undefined}
      />

      <Container className="py-10 md:py-12">
        {status === 'loading' ? (
          <CardGridSkeleton count={3} />
        ) : status === 'error' ? (
          <LoadError title="Sertifikat belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : total === 0 ? (
          <EmptyState icon={Award} title="Belum ada sertifikat" description="Ikuti event hingga selesai atau tuntaskan kursus untuk mendapatkan sertifikat pertama Anda." action={<ButtonLink href="/events">Cari event</ButtonLink>} />
        ) : (
          <>
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <Tabs
                items={[
                  { value: 'all' as Filter, label: 'Semua', count: total },
                  { value: 'ready' as Filter, label: 'Event siap unduh', count: counts.ready },
                  ...(courses.length ? [{ value: 'course' as Filter, label: 'Kursus', count: courses.length }] : []),
                  ...(counts.waiting ? [{ value: 'waiting' as Filter, label: 'Menunggu', count: counts.waiting }] : []),
                  ...(counts.locked ? [{ value: 'locked' as Filter, label: 'Terkunci', count: counts.locked }] : []),
                ]}
                value={filter}
                onChange={setFilter}
              />
              <SearchField value={search} onChange={setSearch} placeholder="Cari sertifikat…" className="md:w-72" />
            </div>

            {eventList.length + courseList.length === 0 ? (
              <p className="py-16 text-center text-[15px] text-ink-2">Tidak ada sertifikat yang cocok.</p>
            ) : (
              <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {eventList.map((r) => {
                  const ev = r.event!;
                  const kind = kindOf(r);
                  const past = eventPhase(ev.start_time, ev.end_time) === 'past';
                  return (
                    <article key={`e${r.id}`} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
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
                        <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">Webinar · {fmtDate(ev.start_time, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-ink line-clamp-2">{ev.title}</h3>
                        {r.name && <p className="mt-1 break-words text-[13px] text-ink-3">a.n. {r.name}</p>}
                        {kind === 'ready' && <CodeLine code={r.certificate_code} />}
                        <div className="mt-auto pt-5">
                          {kind === 'ready' ? (
                            <div className="space-y-2">
                              <Button className="w-full" onClick={() => downloadEvent(r)} disabled={!!busy}>{busy === `e${r.id}` ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}Unduh sertifikat</Button>
                              {ev.certificate_link && <a href={ev.certificate_link} target="_blank" rel="noopener noreferrer" className={buttonClass('ghost', 'sm', 'w-full')}><FileText size={14} />Berkas dari penyelenggara<ExternalLink size={12} /></a>}
                            </div>
                          ) : kind === 'locked' ? (
                            <p className="text-[13px] leading-relaxed text-ink-3">Anda terdaftar dengan tiket Basic. Sertifikat event ini hanya untuk peserta Premium.</p>
                          ) : (
                            <p className="flex items-start gap-2 text-[13px] leading-relaxed text-ink-3"><Clock size={14} className="mt-0.5 shrink-0" /><span>{past ? 'Sertifikat sedang disiapkan.' : 'Terbit otomatis setelah event selesai.'} <Link href={`/my-events/${ev.slug}`} className="font-medium text-ink hover:underline">Ruang event</Link></span></p>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}

                {courseList.map((c) => (
                  <article key={`c${c.id}`} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                    <Cover src={c.course.thumbnail} title={c.course.title} ratio="aspect-[16/10]" />
                    <div className="flex flex-1 flex-col p-5">
                      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink"><GraduationCap size={13} />Kursus{c.issued_at ? ` · ${fmtDate(c.issued_at, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</p>
                      <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-ink line-clamp-2">{c.course.title}</h3>
                      <CodeLine code={c.code} />
                      <div className="mt-auto pt-5">
                        <Button className="w-full" onClick={() => downloadCourse(c)} disabled={!!busy}>{busy === `c${c.id}` ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}Unduh sertifikat</Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </Container>
    </>
  );
}
