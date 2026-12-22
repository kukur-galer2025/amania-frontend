"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight, Award, BarChart3, ChevronDown, Clock, GraduationCap, Infinity as InfinityIcon, Loader2, Lock,
  PlayCircle, RefreshCw, Star, Users,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { rememberRedirect } from '@/app/utils/authRedirect';
import { LoadError } from '@/app/components/AuthGate';
import RichText from '@/app/components/ui/RichText';
import ShareButton from '@/app/components/ui/ShareButton';
import AdSlot from '@/app/components/ads/AdSlot';
import { PaymentDialog } from '@/app/components/ui/payment';
import { Cover, CourseCard, Rating, type CourseLike } from '@/app/components/ui/cards';
import { Breadcrumbs, Button, ButtonLink, Container, EmptyState, Eyebrow, SectionHeader, Skeleton, StrikePrice, buttonClass } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cx, durationLabel, fmtDate, levelLabel, priceLabel, stripHtml } from '@/app/components/ui/format';

type Lesson = { id: number; title: string; is_preview?: boolean | number; duration_minutes?: number };
type Section = { id: number; title: string; lessons?: Lesson[] };
type Review = { id: number; rating: number; comment?: string; created_at: string; user?: { name?: string; avatar?: string | null } };
type CourseDetail = CourseLike & {
  id: number;
  description?: string;
  sections?: Section[];
  reviews?: Review[];
  user_review?: { rating: number; comment?: string } | null;
  is_enrolled?: boolean;
  instructor?: { name?: string; avatar?: string | null; role?: string; bio?: string | null } | null;
};

export default function CourseDetailClient() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [related, setRelated] = useState<CourseLike[]>([]);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [loggedIn, setLoggedIn] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  useEffect(() => {
    // Status login hanya bisa dibaca di browser.
    setLoggedIn(!!safeStorage.getItem('user') && !!safeStorage.getItem('token'));
  }, []);

  const loadCourse = useCallback(async () => {
    const res = await apiFetch(`/courses/${slug}`, { cache: 'no-store' });
    const json = await res.json().catch(() => null);
    return { res, json };
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { res, json } = await loadCourse();
        if (cancelled) return;
        if (res.ok && json?.success) {
          const c: CourseDetail = json.data;
          setCourse(c);
          setStatus('ok');
          if (c.sections?.length) setOpen(new Set([c.sections[0].id]));
          if (c.user_review) { setRating(c.user_review.rating); setComment(c.user_review.comment || ''); }
        } else {
          setStatus(res.status === 404 || json?.success === false ? 'notfound' : 'error');
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
      try {
        const r = await apiFetch('/courses');
        const j = await r.json();
        if (!cancelled && r.ok && j.success) setRelated((j.data || []).filter((c: CourseLike) => c.slug !== slug).slice(0, 3));
      } catch { /* rekomendasi opsional */ }
    })();
    return () => { cancelled = true; };
  }, [slug, reload, loadCourse]);

  const stats = useMemo(() => {
    const sections = course?.sections || [];
    const lessons = sections.reduce((n, s) => n + (s.lessons?.length || 0), 0);
    const minutes = sections.reduce((n, s) => n + (s.lessons || []).reduce((m, l) => m + (l.duration_minutes || 0), 0), 0);
    const previews = sections.reduce((n, s) => n + (s.lessons || []).filter((l) => l.is_preview).length, 0);
    return { lessons, minutes, previews };
  }, [course]);

  const checkout = async (proof: File | null, voucherCode: string | null, free = false) => {
    if (!course) return;
    setEnrolling(true);
    const tid = toast.loading('Memproses pendaftaran…');
    try {
      const fd = new FormData();
      fd.append('course_id', String(course.id));
      fd.append('method', 'MANUAL_QRIS');
      if (proof) fd.append('payment_proof', proof);
      if (voucherCode) fd.append('voucher_code', voucherCode);
      const res = await apiFetch('/checkout/course', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) {
        const msg = String(json.message || '').toLowerCase();
        if (msg.includes('sudah memiliki') || msg.includes('already')) {
          toast.success('Anda sudah memiliki kursus ini.', { id: tid });
          router.push(`/learn/${slug}`);
        } else {
          toast.error(json.message || 'Gagal memproses pesanan.', { id: tid });
        }
        return;
      }
      setPayOpen(false);
      if (json.is_free || free) { toast.success('Kursus berhasil diklaim. Selamat belajar!', { id: tid }); router.push(`/learn/${slug}`); return; }
      if (json.checkout_url) { toast.success('Mengarahkan ke pembayaran…', { id: tid }); window.location.href = json.checkout_url; return; }
      toast.success('Bukti terkirim. Akses aktif setelah diverifikasi.', { id: tid });
      router.push('/my-courses');
    } catch {
      toast.error('Koneksi bermasalah. Coba lagi.', { id: tid });
    } finally {
      setEnrolling(false);
    }
  };

  const enroll = () => {
    if (!loggedIn) {
      rememberRedirect(`/courses/${slug}`);
      toast('Masuk dulu untuk mendaftar kursus.', { icon: '🔒' });
      router.push('/login');
      return;
    }
    if (!Number(course?.price || 0)) { checkout(null, null, true); return; }
    setPayOpen(true);
  };

  const submitReview = async () => {
    if (!rating) { toast.error('Pilih jumlah bintang terlebih dahulu.'); return; }
    setSavingReview(true);
    try {
      const res = await apiFetch(`/courses/${slug}/reviews`, { method: 'POST', body: JSON.stringify({ rating, comment }) });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success('Ulasan tersimpan. Terima kasih!');
        const { res: r2, json: j2 } = await loadCourse();
        if (r2.ok && j2?.success) setCourse(j2.data);
      } else toast.error(json.message || 'Gagal menyimpan ulasan.');
    } catch {
      toast.error('Terjadi kesalahan.');
    } finally {
      setSavingReview(false);
    }
  };

  if (status === 'loading') {
    return (
      <Container className="py-10">
        <Skeleton className="h-4 w-48" />
        <div className="mt-10 grid gap-12 lg:grid-cols-12 grid-cols-1">
          <div className="space-y-4 lg:col-span-7"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-2/3" /><Skeleton className="h-24 w-full" /></div>
          <Skeleton className="aspect-video w-full rounded-2xl lg:col-span-5" />
        </div>
      </Container>
    );
  }
  if (status === 'error') return <Container className="py-16"><LoadError title="Kursus belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} /></Container>;
  if (status === 'notfound' || !course) {
    return <Container className="py-16"><EmptyState icon={GraduationCap} title="Kursus tidak ditemukan" description="Kursus ini mungkin sudah tidak tersedia." action={<ButtonLink href="/courses">Lihat semua kursus</ButtonLink>} /></Container>;
  }

  const price = Number(course.price || 0);
  const enrolled = !!course.is_enrolled;
  const reviews = course.reviews || [];
  const avg = Number(course.avg_rating || 0);
  const sections = course.sections || [];
  const instructorName = course.instructor?.name || 'Tim Amania';
  const plainDesc = stripHtml(course.description);
  const shortDesc = plainDesc.length > 0 && plainDesc.length <= 280;

  const cta = enrolled ? (
    <ButtonLink href={`/learn/${slug}`} size="lg" className="w-full"><PlayCircle size={18} /> Lanjut belajar</ButtonLink>
  ) : (
    <button type="button" onClick={enroll} disabled={enrolling} className={buttonClass('primary', 'lg', 'w-full')}>
      {enrolling && <Loader2 size={17} className="animate-spin" />}
      {price ? `Beli kursus · ${priceLabel(price)}` : 'Ikuti kursus gratis'}
    </button>
  );

  return (
    <>
      {/* ═══════════ KEPALA ═══════════ */}
      <header className="border-b border-line">
        <Container className="pt-8 pb-12 md:pt-10 md:pb-14">
          <div className="flex items-center justify-between gap-4">
            <Breadcrumbs items={[{ label: 'Kursus', href: '/courses' }, { label: course.title }]} />
            <ShareButton title={course.title} path={`/courses/${slug}`} />
          </div>
          <div className="mt-8 max-w-3xl">
            <Eyebrow>{course.category?.name || 'Kursus'} · {levelLabel(course.level)}</Eyebrow>
            <h1 className="mt-5 font-serif text-[2rem] font-semibold leading-[1.1] text-ink text-balance md:text-5xl">{course.title}</h1>
            {shortDesc && <p className="mt-5 text-lg leading-relaxed text-ink-2 text-pretty">{plainDesc}</p>}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px] text-ink-2">
              <span className="flex items-center gap-2.5">
                <img src={avatarUrl(course.instructor)} onError={avatarFallback(instructorName)} alt="" className="h-8 w-8 rounded-full object-cover ring-1 ring-line" />
                <span>oleh <strong className="font-semibold text-ink">{instructorName}</strong></span>
              </span>
              {avg > 0 && <Rating value={avg} count={course.reviews_count} />}
              {!!course.students_count && <span className="inline-flex items-center gap-1.5"><Users size={15} className="text-ink-3" />{course.students_count} peserta</span>}
              <span className="inline-flex items-center gap-1.5"><BarChart3 size={15} className="text-ink-3" />{levelLabel(course.level)}</span>
            </div>
          </div>
        </Container>
      </header>

      <Container className="grid grid-cols-1 gap-12 pb-32 pt-10 lg:grid-cols-12 lg:gap-14 lg:pb-20 lg:pt-12">
        <div className="min-w-0 space-y-14 lg:col-span-8">
          {/* Tentang (hanya bila deskripsinya panjang) */}
          {plainDesc && !shortDesc && (
            <section className="border-b border-line pb-10">
              <Eyebrow>Tentang kursus</Eyebrow>
              <RichText html={course.description} className="mt-6" />
            </section>
          )}

          {/* Kurikulum */}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow>Kurikulum</Eyebrow>
                <h2 className="mt-4 font-serif text-2xl font-semibold text-ink md:text-3xl">Isi kursus</h2>
              </div>
              <p className="text-sm text-ink-3">{sections.length} bab · {stats.lessons} materi{stats.minutes ? ` · ${durationLabel(stats.minutes)}` : ''}</p>
            </div>
            {sections.length === 0 ? (
              <p className="mt-6 rounded-xl border border-dashed border-line-strong p-8 text-center text-ink-2">Kurikulum sedang disusun.</p>
            ) : (
              <div className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {sections.map((s, i) => {
                  const isOpen = open.has(s.id);
                  const mins = (s.lessons || []).reduce((n, l) => n + (l.duration_minutes || 0), 0);
                  return (
                    <div key={s.id}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpen((prev) => { const n = new Set(prev); if (n.has(s.id)) n.delete(s.id); else n.add(s.id); return n; })}
                        className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-sunken/60"
                      >
                        <span className="font-serif text-lg font-semibold text-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-ink">{s.title}</span>
                          <span className="text-[12.5px] text-ink-3">{s.lessons?.length || 0} materi{mins ? ` · ${durationLabel(mins)}` : ''}</span>
                        </span>
                        <ChevronDown size={18} className={cx('shrink-0 text-ink-3 transition-transform', isOpen && 'rotate-180')} />
                      </button>
                      {isOpen && (
                        <ul className="border-t border-line bg-paper/60">
                          {(s.lessons || []).map((l) => (
                            <li key={l.id} className="flex items-center gap-3 px-5 py-3 pl-14 text-[14px]">
                              {l.is_preview || enrolled ? <PlayCircle size={16} className="shrink-0 text-accent" /> : <Lock size={15} className="shrink-0 text-ink-3" />}
                              <span className={cx('min-w-0 flex-1 truncate', l.is_preview || enrolled ? 'text-ink' : 'text-ink-2')}>{l.title}</span>
                              {!!l.is_preview && !enrolled && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-ink">Pratinjau</span>}
                              {!!l.duration_minutes && <span className="shrink-0 text-[12.5px] tabular-nums text-ink-3">{l.duration_minutes} mnt</span>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <AdSlot slot="kursus_detail" className="border-t border-line pt-10" />

          {/* Instruktur */}
          <section className="border-t border-line pt-10">
            <Eyebrow>Instruktur</Eyebrow>
            <div className="mt-6 flex items-start gap-5">
              <img src={avatarUrl(course.instructor)} onError={avatarFallback(instructorName)} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover ring-1 ring-line" />
              <div>
                <p className="font-serif text-2xl font-semibold text-ink">{instructorName}</p>
                <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-2">{course.instructor?.bio || 'Pengajar di Amania. Materi disusun bersama tim kurikulum agar praktis dan mudah diikuti.'}</p>
              </div>
            </div>
          </section>

          {/* Ulasan */}
          <section className="border-t border-line pt-10">
            <Eyebrow>Ulasan peserta</Eyebrow>
            {reviews.length > 0 && <div className="mt-6 grid gap-8 md:grid-cols-[12rem_1fr]">
              <div>
                <p className="font-serif text-6xl font-semibold leading-none text-ink">{avg ? avg.toFixed(1) : '–'}</p>
                <div className="mt-2 flex gap-0.5">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={16} className={s <= Math.round(avg) ? 'fill-amber-400 text-amber-400' : 'text-line-strong'} />)}</div>
                <p className="mt-1.5 text-[13px] text-ink-3">{course.reviews_count || reviews.length} ulasan</p>
              </div>
              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const n = reviews.filter((r) => r.rating === star).length;
                  const pct = reviews.length ? (n / reviews.length) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-3 text-[13px] text-ink-3">
                      <span className="w-3 tabular-nums">{star}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} /></div>
                      <span className="w-6 text-right tabular-nums">{n}</span>
                    </div>
                  );
                })}
              </div>
            </div>}

            {enrolled && (
              <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
                <p className="font-serif text-lg font-semibold text-ink">{course.user_review ? 'Perbarui ulasan Anda' : 'Bagaimana kursus ini menurut Anda?'}</p>
                <div className="mt-3 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button key={s} type="button" aria-label={`${s} bintang`} onMouseEnter={() => setHover(s)} onClick={() => setRating(s)} className="p-0.5">
                      <Star size={26} className={s <= (hover || rating) ? 'fill-amber-400 text-amber-400' : 'text-line-strong'} />
                    </button>
                  ))}
                  {rating > 0 && <span className="ml-2 text-sm font-semibold text-ink">{rating}/5</span>}
                </div>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Ceritakan pengalaman belajar Anda (opsional)…" className="mt-4 w-full resize-none rounded-xl border border-line bg-paper px-4 py-3 text-[15px] text-ink outline-none placeholder:text-ink-3 focus:border-accent" />
                <Button className="mt-3" onClick={submitReview} disabled={savingReview || !rating}>{savingReview && <Loader2 size={15} className="animate-spin" />}{course.user_review ? 'Perbarui ulasan' : 'Kirim ulasan'}</Button>
              </div>
            )}

            {reviews.length > 0 ? (
              <ul className="mt-8 divide-y divide-line border-y border-line">
                {reviews.slice(0, 10).map((r) => (
                  <li key={r.id} className="flex gap-4 py-5">
                    <img src={avatarUrl(r.user)} onError={avatarFallback(r.user?.name)} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" loading="lazy" />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-3 text-sm">
                        <span className="font-semibold text-ink">{r.user?.name || 'Peserta'}</span>
                        <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={12} className={s <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-line-strong'} />)}</span>
                        <span className="text-[12.5px] text-ink-3">{fmtDate(r.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </p>
                      {r.comment && <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{r.comment}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-6 flex items-center gap-4 rounded-2xl border border-dashed border-line-strong px-5 py-6">
                <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={18} className="text-line-strong" />)}</div>
                <p className="text-[15px] text-ink-2">Belum ada ulasan. {enrolled ? 'Jadilah yang pertama memberi penilaian.' : 'Ulasan muncul setelah peserta menyelesaikan kursus.'}</p>
              </div>
            )}
          </section>
        </div>

        {/* ═══════════ KOTAK HARGA ═══════════ */}
        <aside className="order-first lg:order-none lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <Cover src={course.thumbnail} title={course.title} label={course.category?.name || 'Kursus'} ratio="aspect-video" />
            <div className="p-6">
              {enrolled ? (
                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Anda sudah terdaftar di kursus ini.</p>
              ) : (
                <>
                  <StrikePrice price={price} size="md" />
                  <p className="mt-1 font-serif text-3xl font-semibold text-ink">{priceLabel(price)}</p>
                </>
              )}
              <div className="mt-5 hidden lg:block">{cta}</div>
              <ul className="mt-6 space-y-3 border-t border-line pt-5 text-[14px] text-ink-2">
                <li className="flex items-center gap-3"><PlayCircle size={17} className="text-accent" />{stats.lessons} materi video{stats.minutes ? ` · ${durationLabel(stats.minutes)}` : ''}</li>
                {stats.previews > 0 && !enrolled && <li className="flex items-center gap-3"><Clock size={17} className="text-accent" />{stats.previews} materi bisa dicoba gratis</li>}
                <li className="flex items-center gap-3"><InfinityIcon size={17} className="text-accent" />Akses selamanya</li>
                <li className="flex items-center gap-3"><RefreshCw size={17} className="text-accent" />Pembaruan materi gratis</li>
                <li className="flex items-center gap-3"><Award size={17} className="text-accent" />Sertifikat penyelesaian</li>
              </ul>
            </div>
          </div>
        </aside>
      </Container>

      {related.length > 0 && (
        <section className="border-t border-line bg-surface py-16">
          <Container>
            <SectionHeader eyebrow="Lanjutkan belajar" title="Kursus lainnya" href="/courses" />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((c) => <CourseCard key={c.slug} course={c} className="bg-paper" />)}</div>
          </Container>
        </section>
      )}

      {/* Bar beli (mobile) */}
      <div data-mobile-buybar="lg" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.12em] text-ink-3">{enrolled ? 'Status' : 'Harga'}</p>
            {!enrolled && <StrikePrice price={price} size="xs" badge={false} />}
            <p className="font-serif text-xl font-semibold text-ink">{enrolled ? 'Terdaftar' : priceLabel(price)}</p>
          </div>
          <div className="flex-1">
            {enrolled ? (
              <Link href={`/learn/${slug}`} className={buttonClass('primary', 'lg', 'w-full')}>Lanjut belajar <ArrowRight size={17} /></Link>
            ) : (
              <button type="button" onClick={enroll} disabled={enrolling} className={buttonClass('primary', 'lg', 'w-full')}>{price ? 'Beli kursus' : 'Ikuti gratis'}</button>
            )}
          </div>
        </div>
      </div>

      <PaymentDialog
        open={payOpen}
        onClose={() => setPayOpen(false)}
        itemTitle={course.title}
        amount={price}
        voucherType="course"
        submitting={enrolling}
        onSubmit={(proof, code) => checkout(proof, code)}
      />
    </>
  );
}
