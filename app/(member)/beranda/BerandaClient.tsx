"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight, Award, BadgeCheck, BookOpen, CalendarDays, FileText, GraduationCap, MonitorPlay,
  Newspaper, PlayCircle, ShoppingBag, Ticket, Trophy, Video,
} from 'lucide-react';

import AdSlot, { AdRotator, useSlotAds } from '@/app/components/ads/AdSlot';
import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import {
  ARCHIVE_COVER, ArticleCard, Cover, CourseCard, DateBlock, EventDateArt, EventPhaseBadge, EventRow, ProductCard,
  type ArticleLike, type CourseLike, type EventLike, type ProductLike,
} from '@/app/components/ui/cards';
import { ButtonLink, Container, Eyebrow, SectionHeader, Skeleton } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cx, eventPhase, fmtDate, fmtTime, parseDate, stripHtml } from '@/app/components/ui/format';

type Leader = { id: number; name: string; avatar?: string | null; registrations_count?: number; e_products_count?: number; courses_count?: number };

/** Ambil satu endpoint; kembalikan array data atau null bila gagal. */
async function getList<T>(endpoint: string): Promise<T[] | null> {
  try {
    const res = await apiFetch(endpoint);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? (json.data || []) : null;
  } catch {
    return null;
  }
}

const ts = (d?: string | null) => parseDate(d)?.getTime() ?? 0;

/** Berlangsung → akan datang (terdekat dulu) → selesai (terbaru dulu). */
function sortEvents(list: EventLike[]) {
  const rank = (e: EventLike) => ({ live: 0, upcoming: 1, past: 2 }[eventPhase(e.start_time, e.end_time)]);
  return [...list].sort((a, b) => {
    const ra = rank(a), rb = rank(b);
    if (ra !== rb) return ra - rb;
    return ra === 1 ? ts(a.start_time) - ts(b.start_time) : ts(b.start_time) - ts(a.start_time);
  });
}

const leaderScore = (l: Leader) => (l.registrations_count || 0) + (l.e_products_count || 0) + (l.courses_count || 0);

export default function BerandaClient() {
  const [userName, setUserName] = useState<string | null>(null);
  const [events, setEvents] = useState<EventLike[] | null>(null);
  const [articles, setArticles] = useState<ArticleLike[] | null>(null);
  const [courses, setCourses] = useState<CourseLike[] | null>(null);
  const [products, setProducts] = useState<ProductLike[] | null>(null);
  const [leaders, setLeaders] = useState<Leader[] | null>(null);
  const [leaderScope, setLeaderScope] = useState<'month' | 'all'>('month');
  // Sorotan hero bisa diisi poster/iklan dari admin (slot "beranda_sorotan").
  const spotlight = useSlotAds('beranda_sorotan');

  useEffect(() => {
    try {
      const token = safeStorage.getItem('token');
      if (token && token !== 'null' && token.length > 10) {
        const u = JSON.parse(safeStorage.getItem('user') || 'null');
        // Nama user hanya ada di browser (setelah hydrate).
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUserName(u?.name ? String(u.name).split(' ')[0] : 'Pembelajar');
      }
    } catch { /* abaikan */ }

    // Tiap bagian dimuat sendiri: begitu datanya tiba, langsung tampil.
    getList<EventLike>('/events').then((d) => setEvents(sortEvents(d || [])));
    getList<ArticleLike>('/articles').then((d) => setArticles([...(d || [])].sort((a, b) => ts(b.created_at) - ts(a.created_at))));
    getList<CourseLike & { created_at?: string }>('/courses').then((d) => setCourses([...(d || [])].sort((a, b) => Number(b.popularity_score || 0) - Number(a.popularity_score || 0) || ts(b.created_at) - ts(a.created_at))));
    getList<ProductLike>('/e-products').then((d) => setProducts(d || []));
    Promise.all([getList<Leader>('/leaderboard?filter=month'), getList<Leader>('/leaderboard?filter=all')]).then(([month, all]) => {
      if (month && month.length > 0) setLeaders(month.slice(0, 5));
      else { setLeaders((all || []).slice(0, 5)); setLeaderScope('all'); }
    });
  }, []);

  const featured = events?.[0] ?? null;
  const featuredPhase = featured ? eventPhase(featured.start_time, featured.end_time) : 'past';
  const featuredPast = featuredPhase === 'past';
  const upcomingCount = useMemo(() => (events || []).filter((e) => eventPhase(e.start_time, e.end_time) !== 'past').length, [events]);

  // Rak e-produk: utamakan materi webinar & variasi kategori.
  const shelf = useMemo(() => {
    // Dalam tiap kategori, yang sedang populer (skor berpeluruhan waktu) tampil lebih dulu.
    const list = [...(products || [])].sort((a, b) => Number(b.popularity_score || 0) - Number(a.popularity_score || 0));
    const byCat = new Map<string, ProductLike[]>();
    list.forEach((p) => {
      const k = p.category?.name || 'Lainnya';
      byCat.set(k, [...(byCat.get(k) || []), p]);
    });
    const out: ProductLike[] = [];
    const queues = [...byCat.values()];
    while (out.length < 8 && queues.some((q) => q.length)) queues.forEach((q) => { const p = q.shift(); if (p && out.length < 8) out.push(p); });
    return out;
  }, [products]);

  return (
    <>
      {/* ═══════════ HERO ═══════════ */}
      <section className="relative overflow-hidden border-b border-line">
        <Container className="grid grid-cols-1 gap-12 py-12 md:py-16 lg:grid-cols-12 lg:gap-16 lg:py-20">
          <div className="flex flex-col justify-center lg:col-span-7">
            <Eyebrow>{userName ? `Selamat datang kembali, ${userName}` : 'Webinar · Kursus · E-Produk · Artikel'}</Eyebrow>
            <h1 className="mt-6 font-serif text-[2.6rem] font-semibold leading-[1.04] text-ink text-balance sm:text-6xl lg:text-[4.25rem]">
              Belajar bersama para <em className="font-medium italic text-accent-ink">praktisi</em> &amp; akademisi.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2 text-pretty">
              Webinar untuk dosen dan peneliti, kursus terstruktur, materi siap pakai, serta tulisan karier — semua di satu ruang belajar.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/events" size="lg">Lihat agenda webinar <ArrowRight size={17} /></ButtonLink>
              {userName ? (
                <ButtonLink href="/my-events" variant="outline" size="lg">Ruang belajar saya</ButtonLink>
              ) : (
                <ButtonLink href="/register" variant="outline" size="lg">Daftar gratis</ButtonLink>
              )}
            </div>

            {userName && (
              <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
                {[
                  { href: '/dashboard/ticket', label: 'Tiket saya', icon: Ticket },
                  { href: '/my-courses', label: 'Kursus saya', icon: GraduationCap },
                  { href: '/my-e-products', label: 'Koleksi', icon: FileText },
                  { href: '/certificates', label: 'Sertifikat', icon: Award },
                ].map((q) => (
                  <Link key={q.href} href={q.href} className="group flex items-center gap-2.5 bg-surface px-4 py-3.5 text-[13.5px] font-medium text-ink-2 hover:text-ink">
                    <q.icon size={17} className="text-accent" /> {q.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Sorotan event */}
          <div className="lg:col-span-5">
            {events === null || spotlight === null ? (
              <Skeleton className="h-[460px] w-full rounded-2xl" />
            ) : spotlight.length > 0 ? (
              <AdRotator ads={spotlight} format="kotak" />
            ) : featured ? (
              <Link
                href={`/events/${featured.slug}`}
                className={cx(
                  'group block overflow-hidden rounded-2xl text-on-navy',
                  featuredPast ? 'bg-zinc-700 dark:bg-zinc-800' : 'bg-navy shadow-[0_30px_60px_-30px_rgba(15,27,61,0.6)]',
                )}
              >
                <Cover
                  src={featured.image}
                  title={featured.title}
                  ratio="aspect-[16/9]"
                  priority
                  className={cx(featuredPast && ARCHIVE_COVER)}
                  imgClassName="transition-transform duration-700 group-hover:scale-[1.03]"
                  fallback={<EventDateArt date={featured.start_time} venue={featured.venue} />}
                >
                  <EventPhaseBadge start={featured.start_time} end={featured.end_time} className="absolute left-4 top-4" />
                </Cover>
                <div className={cx('p-6 md:p-7', !featuredPast && 'bg-dots')}>
                  <p className={cx('text-[11px] font-semibold uppercase tracking-[0.18em]', featuredPast ? 'text-zinc-300' : 'text-amber-300')}>
                    {featuredPast ? 'Arsip · sesi terakhir' : featuredPhase === 'live' ? 'Sedang berlangsung' : 'Sorotan minggu ini'}
                  </p>
                  <div className="mt-3 flex gap-4">
                    <DateBlock date={featured.start_time} tone="light" muted={featuredPast} />
                    <div className="min-w-0">
                      <h2 className={cx('font-serif text-xl font-semibold leading-snug line-clamp-3 md:text-[1.4rem]', featuredPast ? 'text-white/85' : 'text-white')}>{featured.title}</h2>
                      <p className="mt-2 text-[13px] text-white/65">{fmtDate(featured.start_time, { weekday: 'long', day: 'numeric', month: 'long', year: featuredPast ? 'numeric' : undefined })} · {fmtTime(featured.start_time)} WIB · {featured.venue || 'Online'}</p>
                    </div>
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
                    <span className="text-sm text-white/80">
                      {featuredPast ? 'Sudah berlangsung' : `${Number(featured.basic_price || 0) ? `Mulai ${Number(featured.basic_price).toLocaleString('id-ID')}` : 'Gratis untuk umum'}${Number(featured.premium_price || 0) ? ' · ada kelas Premium' : ''}`}
                    </span>
                    <span className={cx('inline-flex items-center gap-1.5 text-sm font-semibold', featuredPast ? 'text-zinc-200' : 'text-amber-300')}>
                      {featuredPast ? 'Lihat arsip' : 'Daftar'} <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="flex h-full min-h-[320px] flex-col justify-end rounded-2xl bg-navy bg-dots p-8 text-on-navy">
                <MonitorPlay size={28} className="text-amber-300" />
                <p className="mt-4 font-serif text-2xl font-semibold">Agenda webinar berikutnya segera hadir.</p>
                <p className="mt-2 text-sm text-white/70">Pantau halaman event atau ikuti kanal WhatsApp Amania.</p>
              </div>
            )}
          </div>
        </Container>
      </section>

      {/* ═══════════ ANGKA KATALOG ═══════════ */}
      <section className="border-b border-line bg-surface">
        <Container className="grid grid-cols-2 divide-line md:grid-cols-4 md:divide-x">
          {[
            { href: '/events', icon: Video, value: events?.length, label: 'Webinar & event', note: upcomingCount ? `${upcomingCount} akan datang` : 'Arsip & rekaman' },
            { href: '/courses', icon: PlayCircle, value: courses?.length, label: 'Kursus online', note: 'Belajar mandiri' },
            { href: '/e-products', icon: ShoppingBag, value: products?.length, label: 'E-produk', note: 'Materi & tools AI' },
            { href: '/articles', icon: Newspaper, value: articles?.length, label: 'Artikel', note: 'Wawasan karier' },
          ].map((s) => (
            <Link key={s.href} href={s.href} className="group flex items-start gap-4 px-2 py-7 md:px-8">
              <s.icon size={20} className="mt-1 shrink-0 text-accent" />
              <div className="min-w-0">
                <p className="font-serif text-3xl font-semibold leading-none text-ink tabular-nums">{s.value ?? '–'}</p>
                <p className="mt-2 text-sm font-medium text-ink"><span className="link-underline">{s.label}</span></p>
                <p className="text-[12.5px] text-ink-3">{s.note}</p>
              </div>
            </Link>
          ))}
        </Container>
      </section>

      <Container><AdSlot slot="beranda_atas" className="mt-12 md:mt-16" /></Container>

      {/* ═══════════ AGENDA WEBINAR ═══════════ */}
      <section className="py-16 md:py-24">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <SectionHeader eyebrow="Agenda" title="Webinar & event" lead="Sesi live bersama narasumber dari kampus, asosiasi, dan industri." href="/events" linkLabel="Semua event" />
            {events === null ? (
              <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
            ) : events.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line-strong p-8 text-center text-ink-2">Belum ada event yang dipublikasikan.</p>
            ) : (
              <div className="divide-y divide-line border-y border-line">
                {events.slice(0, 5).map((e) => <EventRow key={e.slug} event={e} />)}
              </div>
            )}
            <Link href="/calendar" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-ink">
              <CalendarDays size={16} className="text-accent" /> <span className="link-underline">Buka kalender event</span>
            </Link>
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-line bg-surface p-7 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
              <Eyebrow tone="muted">Cara ikut webinar</Eyebrow>
              <h3 className="mt-4 font-serif text-2xl font-semibold leading-snug text-ink">Gratis untuk semua, Premium untuk yang butuh lebih.</h3>
              <ul className="mt-6 space-y-5 text-[14.5px] leading-relaxed text-ink-2">
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sunken text-xs font-semibold text-ink">1</span>
                  <span><strong className="font-semibold text-ink">Daftar gratis</strong> — dapat tautan Zoom dan e-tiket langsung di akun Anda.</span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-ink">2</span>
                  <span><strong className="font-semibold text-ink">Pilih Premium</strong> bila perlu <em>e-sertifikat</em> dan rekaman sesi untuk diputar ulang.</span>
                </li>
                <li className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sunken text-xs font-semibold text-ink">3</span>
                  <span><strong className="font-semibold text-ink">Unduh sertifikat</strong> dari menu Sertifikat setelah sesi selesai.</span>
                </li>
              </ul>
              <div className="mt-7 flex items-center gap-2 rounded-xl bg-sunken px-4 py-3 text-[13px] text-ink-2">
                <BadgeCheck size={17} className="shrink-0 text-emerald-600 dark:text-emerald-400" /> Pembayaran via QRIS & transfer bank.
              </div>
            </div>
          </aside>
        </Container>
      </section>

      <Container><AdSlot slot="beranda_tengah" className="mb-16 md:mb-24" /></Container>

      {/* ═══════════ E-PRODUK ═══════════ */}
      <section className="pb-16 md:pb-24">
        <Container>
          <SectionHeader eyebrow="Toko digital" title="Materi webinar & tools AI siap pakai" lead="Slide narasumber, template, dan aplikasi AI untuk mempercepat pekerjaan Anda." href="/e-products" linkLabel="Semua e-produk" />
          {products === null ? (
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-xl" />)}</div>
          ) : shelf.length === 0 ? (
            <p className="text-ink-2">Belum ada e-produk.</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
              {shelf.map((p) => <ProductCard key={p.slug} product={p} />)}
            </div>
          )}
        </Container>
      </section>

      {/* ═══════════ KURSUS ═══════════ */}
      <section className="border-y border-line bg-surface py-16 md:py-24">
        <Container>
          <SectionHeader eyebrow="Kursus online" title="Belajar mandiri, sesuai ritme Anda" lead="Materi video terstruktur dengan kuis dan sertifikat penyelesaian." href="/courses" linkLabel="Semua kursus" />
          {courses === null ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[380px] rounded-2xl" />)}</div>
          ) : courses.length === 0 ? (
            <p className="text-ink-2">Kursus baru sedang disiapkan.</p>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.slice(0, 3).map((c) => <CourseCard key={c.slug} course={c} className="bg-paper" />)}
            </div>
          )}
        </Container>
      </section>

      {/* ═══════════ ARTIKEL + PERINGKAT ═══════════ */}
      <section className="py-16 md:py-24">
        <Container className="grid grid-cols-1 gap-14 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <SectionHeader eyebrow="Bacaan pilihan" title="Artikel & wawasan" href="/articles" linkLabel="Semua artikel" />
            {articles === null ? (
              <Skeleton className="aspect-[16/9] w-full rounded-xl" />
            ) : articles.length === 0 ? (
              <p className="text-ink-2">Belum ada artikel.</p>
            ) : (
              <div className="grid grid-cols-1 gap-10 md:grid-cols-5">
                <ArticleCard article={articles[0]} variant="feature" className="md:col-span-3" />
                <div className="divide-y divide-line md:col-span-2 [&>*]:py-5 [&>*:first-child]:pt-0">
                  {articles.slice(1, 5).map((a) => <ArticleCard key={a.slug} article={a} variant="compact" />)}
                  {articles.length === 1 && (
                    <div className="text-[14.5px] leading-relaxed text-ink-2">
                      <p className="font-serif text-lg font-semibold text-ink">Tulisan baru setiap pekan.</p>
                      <p className="mt-1">{stripHtml(articles[0].content, 160)}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line px-6 py-5">
                <div>
                  <p className="flex items-center gap-2 font-serif text-xl font-semibold text-ink"><Trophy size={18} className="text-accent" /> Papan peringkat</p>
                  <p className="mt-0.5 text-[12.5px] text-ink-3">{leaderScope === 'month' ? 'Paling aktif bulan ini' : 'Paling aktif sepanjang waktu'}</p>
                </div>
              </div>
              <ol className="divide-y divide-line">
                {leaders === null
                  ? Array.from({ length: 4 }).map((_, i) => <li key={i} className="px-6 py-4"><Skeleton className="h-8 w-full" /></li>)
                  : leaders.length === 0
                    ? <li className="px-6 py-8 text-center text-sm text-ink-3">Jadilah yang pertama di papan peringkat.</li>
                    : leaders.map((l, i) => (
                      <li key={l.id} className="flex items-center gap-4 px-6 py-3.5">
                        <span className={`w-5 text-center font-serif text-lg font-semibold tabular-nums ${i === 0 ? 'text-accent' : 'text-ink-3'}`}>{i + 1}</span>
                        <img src={avatarUrl(l)} onError={avatarFallback(l.name)} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-line" loading="lazy" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{l.name}</span>
                        <span className="text-[12.5px] tabular-nums text-ink-3">{leaderScore(l)} aktivitas</span>
                      </li>
                    ))}
              </ol>
              <Link href="/leaderboard" className="flex items-center justify-center gap-1.5 border-t border-line py-3.5 text-[13px] font-semibold text-ink hover:bg-sunken">
                Lihat peringkat lengkap <ArrowRight size={15} />
              </Link>
            </div>
          </aside>
        </Container>
      </section>

      {/* ═══════════ AJAKAN ═══════════ */}
      <section className="pb-16 md:pb-24">
        <Container>
          <div className="relative overflow-hidden rounded-3xl bg-navy bg-dots px-7 py-12 text-on-navy md:px-14 md:py-16">
            <div className="grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
              <div>
                <Eyebrow tone="light">{userName ? 'Komunitas Amania' : 'Mulai gratis'}</Eyebrow>
                <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight text-white text-balance md:text-[2.75rem]">
                  {userName ? 'Diskusikan materi, temukan kolaborator, dan tumbuh bersama.' : 'Satu akun untuk tiket, kursus, materi, dan sertifikat Anda.'}
                </h2>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
                {userName ? (
                  <ButtonLink href="/community" variant="accent" size="lg">Masuk komunitas <ArrowRight size={17} /></ButtonLink>
                ) : (
                  <>
                    <ButtonLink href="/register" variant="accent" size="lg">Buat akun gratis</ButtonLink>
                    <ButtonLink href="/courses" variant="light" size="lg" className="!bg-white/10 !text-white hover:!bg-white/15"><BookOpen size={17} /> Lihat kursus</ButtonLink>
                  </>
                )}
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
