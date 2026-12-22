"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, CalendarDays, Clock, Download, FileText, Loader2, Lock, MapPin, PlayCircle, Video } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { certificateFileName, downloadBlob } from '@/app/utils/download';
import { LoadError } from '@/app/components/AuthGate';
import RichText from '@/app/components/ui/RichText';
import ShareButton from '@/app/components/ui/ShareButton';
import { Cover, EventDateArt, EventPhaseBadge } from '@/app/components/ui/cards';
import { Breadcrumbs, Button, ButtonLink, Container, EmptyState, Eyebrow, Skeleton, buttonClass } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cx, eventPhase, fmtDate, fmtTime, parseDate, stripHtml } from '@/app/components/ui/format';

type Material = { id: number; title: string; type?: string; link?: string | null; access_tier?: string };
type Speaker = { id: number; name: string; role?: string | null; photo?: string | null };
type RoomEvent = {
  slug: string; title: string; image?: string | null; description?: string; venue?: string | null;
  start_time?: string; end_time?: string | null; join_link?: string | null; join_instructions?: string | null;
  recording_link?: string | null; certificate_link?: string | null; certificate_tier?: string | null;
  materials?: Material[]; speakers?: Speaker[]; user_registration?: { tier?: string; certificate_status?: 'ready' | 'waiting' | 'locked' | 'pending'; certificate_code?: string | null } | null;
};

function useCountdown(start?: string) {
  const [left, setLeft] = useState<string | null>(null);
  useEffect(() => {
    const d = parseDate(start);
    if (!d) return;
    const tick = () => {
      const diff = d.getTime() - Date.now();
      if (diff <= 0) { setLeft(null); return; }
      const days = Math.floor(diff / 86400000), hours = Math.floor((diff / 3600000) % 24), mins = Math.floor((diff / 60000) % 60);
      setLeft(days > 0 ? `${days} hari ${hours} jam` : hours > 0 ? `${hours} jam ${mins} menit` : `${mins} menit`);
    };
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, [start]);
  return left;
}

export default function MyEventDetailClient({ slug }: { slug: string }) {
  const [event, setEvent] = useState<RoomEvent | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const left = useCountdown(event?.start_time);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/my-events/${slug}`);
        if (!res.headers.get('content-type')?.includes('application/json')) throw new Error('bad');
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) { setEvent(json.data); setStatus('ok'); }
        else setStatus(res.status === 404 || res.status === 403 || json.success === false ? 'notfound' : 'error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, reload]);

  const poster = async () => {
    if (!event || busy) return;
    setBusy('poster');
    const tid = toast.loading('Menyiapkan poster…');
    try {
      await downloadBlob(`/my-events/${event.slug}/download-poster`, () => `Poster-${event.slug}.jpg`, 'Gagal mengunduh poster.');
      toast.success('Poster diunduh.', { id: tid });
    } catch (e) {
      toast.error((e as Error).message, { id: tid });
    } finally {
      setBusy(null);
    }
  };

  const downloadCertificate = async () => {
    if (!event || busy) return;
    setBusy('certificate');
    const tid = toast.loading('Menyiapkan sertifikat…');
    try {
      await downloadBlob(`/my-events/${event.slug}/certificate`, certificateFileName(event.title), 'Gagal mengunduh sertifikat.');
      toast.success('Sertifikat diunduh.', { id: tid });
      // Nomor sertifikat dibuat saat unduhan pertama; ambil ulang agar langsung tampil.
      if (!event.user_registration?.certificate_code) {
        const res = await apiFetch(`/my-events/${event.slug}`);
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) setEvent(json.data);
      }
    } catch (e) {
      toast.error((e as Error).message, { id: tid });
    } finally {
      setBusy(null);
    }
  };

  const material = async (m: Material) => {
    if (busy) return;
    setBusy(`m${m.id}`);
    const tid = toast.loading(`Menyiapkan ${m.title}…`);
    try {
      const safe = m.title.replace(/[^a-zA-Z0-9 \-_]/g, '').replace(/\s+/g, '-');
      await downloadBlob(`/my-events/materials/${m.id}/download`, (b) => `${safe}.${b.type.includes('pdf') ? 'pdf' : 'zip'}`, 'Gagal mengunduh materi.');
      toast.success('Materi diunduh.', { id: tid });
    } catch (e) {
      toast.error((e as Error).message, { id: tid });
    } finally {
      setBusy(null);
    }
  };

  if (status === 'loading') return <Container className="py-10"><Skeleton className="h-4 w-48" /><Skeleton className="mt-8 h-12 w-3/4" /><div className="mt-10 grid gap-10 lg:grid-cols-12 grid-cols-1"><div className="space-y-4 lg:col-span-8"><Skeleton className="h-40 w-full rounded-2xl" /><Skeleton className="h-64 w-full rounded-2xl" /></div><Skeleton className="h-80 rounded-2xl lg:col-span-4" /></div></Container>;
  if (status === 'error') return <Container className="py-16"><LoadError title="Ruang event belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} /></Container>;
  if (status === 'notfound' || !event) {
    return <Container className="py-16"><EmptyState icon={Lock} title="Ruang event tidak tersedia" description="Anda belum terdaftar atau pendaftaran belum diverifikasi." action={<ButtonLink href="/dashboard/ticket">Cek Tiket Saya</ButtonLink>} /></Container>;
  }

  const tier = event.user_registration?.tier;
  const premium = tier === 'premium';
  const phase = eventPhase(event.start_time, event.end_time);
  const materials = event.materials || [];
  const certStatus = event.user_registration?.certificate_status;
  const certCode = event.user_registration?.certificate_code;
  const certLocked = certStatus ? certStatus === 'locked' : event.certificate_tier === 'premium' && !premium;
  const hasAccess = !!(event.join_link || event.join_instructions || event.recording_link);

  return (
    <>
      <header className="border-b border-line">
        <Container className="pt-8 pb-10">
          <div className="flex items-center justify-between gap-4">
            <Breadcrumbs items={[{ label: 'Event Saya', href: '/my-events' }, { label: event.title }]} />
            <ShareButton title={event.title} path={`/events/${event.slug}`} />
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <EventPhaseBadge start={event.start_time} end={event.end_time} />
            <span className={cx('rounded-full px-2.5 py-1 text-[12px] font-semibold', premium ? 'bg-navy text-amber-300' : 'bg-sunken text-ink-2')}>Tiket {premium ? 'Premium' : 'Basic'}</span>
          </div>
          <h1 className="mt-4 max-w-4xl font-serif text-[2rem] font-semibold leading-[1.1] text-ink text-balance md:text-[2.8rem]">{event.title}</h1>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[14.5px] text-ink-2">
            <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} className="text-ink-3" />{fmtDate(event.start_time, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span className="inline-flex items-center gap-1.5"><Clock size={15} className="text-ink-3" />{fmtTime(event.start_time)}{event.end_time ? `–${fmtTime(event.end_time)}` : ''} WIB</span>
            {event.venue && <span className="inline-flex items-center gap-1.5"><MapPin size={15} className="text-ink-3" />{event.venue}</span>}
          </p>
        </Container>
      </header>

      <Container className="grid grid-cols-1 gap-10 py-10 md:py-12 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 space-y-12 lg:col-span-8">
          {/* Akses live & rekaman */}
          <section className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="flex flex-col gap-5 bg-navy p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-amber-300">{phase === 'past' ? 'Event telah selesai' : phase === 'live' ? 'Sedang berlangsung' : 'Dimulai dalam'}</p>
                <p className="mt-2 font-serif text-2xl font-semibold">{phase === 'upcoming' ? left || 'Sebentar lagi' : phase === 'live' ? 'Silakan bergabung sekarang' : 'Terima kasih sudah hadir'}</p>
              </div>
              {event.join_link && phase !== 'past' && (
                <a href={event.join_link} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-semibold text-navy hover:bg-amber-300"><Video size={17} />Gabung pertemuan</a>
              )}
            </div>
            <div className="divide-y divide-line">
              {(event.join_link || event.join_instructions) && (
                <div className="p-6 sm:p-7">
                  <p className="font-medium text-ink">Akses pertemuan live</p>
                  {event.join_instructions ? <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">{event.join_instructions}</p> : <p className="mt-2 text-[14.5px] text-ink-2">Gunakan tombol gabung untuk masuk ke ruang pertemuan.</p>}
                  {event.join_link && phase === 'past' && <a href={event.join_link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block break-all text-[13.5px] text-accent-ink underline underline-offset-4">{event.join_link}</a>}
                </div>
              )}
              {event.recording_link && (
                <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
                  <div>
                    <p className="flex items-center gap-2 font-medium text-ink"><PlayCircle size={17} className="text-accent" />Rekaman sesi</p>
                    <p className="mt-1 text-[14px] text-ink-2">Tonton ulang sesi kapan saja.</p>
                  </div>
                  <a href={event.recording_link} target="_blank" rel="noopener noreferrer" className={buttonClass('outline', 'md')}><PlayCircle size={16} />Tonton rekaman</a>
                </div>
              )}
              {!hasAccess && <p className="p-6 text-[14.5px] text-ink-2 sm:p-7">Tautan pertemuan akan muncul di sini menjelang acara dimulai.</p>}
            </div>
          </section>

          {/* Materi */}
          <section>
            <div className="flex items-end justify-between gap-4">
              <div><Eyebrow>Materi</Eyebrow><h2 className="mt-4 font-serif text-2xl font-semibold text-ink">Modul & dokumen</h2></div>
              {materials.length > 0 && <p className="text-sm text-ink-3">{materials.length} materi</p>}
            </div>
            {materials.length === 0 ? (
              <p className="mt-6 rounded-xl border border-dashed border-line-strong p-8 text-center text-[15px] text-ink-2">Materi akan dibagikan pemateri menjelang atau sesudah acara.</p>
            ) : (
              <ul className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {materials.map((m, i) => {
                  const locked = m.access_tier === 'premium' && !premium;
                  const isVideo = m.type === 'video';
                  return (
                    <li key={m.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-4">
                        <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', locked ? 'bg-sunken text-ink-3' : 'bg-accent-soft text-accent-ink')}>{isVideo ? <Video size={19} /> : <FileText size={19} />}</span>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink-3">Modul {i + 1}{m.access_tier === 'premium' && <span className="ml-2 text-accent-ink">· Premium</span>}</p>
                          <p className="mt-0.5 font-medium text-ink">{m.title}</p>
                        </div>
                      </div>
                      {locked ? (
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-3"><Lock size={14} />Khusus Premium</span>
                      ) : isVideo && m.link ? (
                        <a href={m.link} target="_blank" rel="noopener noreferrer" className={buttonClass('outline', 'sm')}><PlayCircle size={14} />Tonton</a>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => material(m)} disabled={!!busy}>{busy === `m${m.id}` ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}Unduh</Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Tentang */}
          {stripHtml(event.description) && (
            <section>
              <Eyebrow>Tentang event</Eyebrow>
              <RichText html={event.description} quill className="mt-6" />
            </section>
          )}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <Cover src={event.image} title={event.title} ratio="aspect-[4/5]" fit="contain" className="bg-sunken" fallback={<EventDateArt date={event.start_time} venue={event.venue} />} />
            {event.image && (
              <div className="p-4">
                <Button variant="outline" className="w-full" onClick={poster} disabled={!!busy}>{busy === 'poster' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}Unduh poster</Button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6">
            <p className="flex items-center gap-2 font-serif text-lg font-semibold text-ink"><Award size={18} className="text-accent" />Sertifikat</p>
            {certLocked ? (
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">Sertifikat event ini khusus peserta Premium.</p>
            ) : certStatus === 'ready' ? (
              <>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-2">Sertifikat Anda sudah terbit, lengkap dengan nomor dan QR untuk verifikasi keaslian.</p>
                <Button className="mt-4 w-full" onClick={downloadCertificate} disabled={!!busy}>{busy === 'certificate' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}Unduh sertifikat (PDF)</Button>
                {certCode && (
                  <p className="mt-3 text-[12.5px] text-ink-3">
                    No. <span className="font-mono font-semibold text-ink-2">{certCode}</span> · <Link href={`/verifikasi/?kode=${encodeURIComponent(certCode)}`} className="font-medium text-ink underline-offset-2 hover:underline">Cek keaslian</Link>
                  </p>
                )}
              </>
            ) : (
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{phase === 'past' ? 'Sertifikat sedang disiapkan.' : 'Sertifikat bisa diunduh otomatis begitu event selesai.'}</p>
            )}
            {!certLocked && event.certificate_link && (
              <a href={event.certificate_link} target="_blank" rel="noopener noreferrer" className={buttonClass('outline', 'md', 'mt-3 w-full')}><FileText size={15} />Berkas dari penyelenggara</a>
            )}
          </div>

          {!!event.speakers?.length && (
            <div className="rounded-2xl border border-line bg-surface p-6">
              <p className="font-serif text-lg font-semibold text-ink">Narasumber</p>
              <ul className="mt-4 space-y-4">
                {event.speakers.map((s) => (
                  <li key={s.id} className="flex items-center gap-3">
                    <img src={avatarUrl({ name: s.name, avatar: s.photo })} onError={avatarFallback(s.name)} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-line" />
                    <div className="min-w-0"><p className="truncate font-medium text-ink">{s.name}</p>{s.role && <p className="truncate text-[13px] text-ink-3">{s.role}</p>}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </Container>
    </>
  );
}
