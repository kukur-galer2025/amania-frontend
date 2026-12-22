"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BadgeCheck, CalendarDays, Loader2, MapPin, Search, ShieldAlert, ShieldCheck, User } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import { Button, Container, PageHeader } from '@/app/components/ui/primitives';
import { fmtDate } from '@/app/components/ui/format';

type Result = {
  code: string; type: 'event' | 'course'; type_label: string; name: string; title: string;
  date?: string | null; venue?: string | null; organizer?: string | null; tier?: string | null; issued_at?: string | null; url?: string;
};
type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'found'; data: Result } | { kind: 'notfound'; code: string } | { kind: 'error' };

export default function VerifikasiClient() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = (params.get('kode') || '').trim();
  const [code, setCode] = useState(initial);
  const [state, setState] = useState<State>({ kind: 'idle' });

  const check = useCallback(async (value: string) => {
    const c = value.trim().toUpperCase();
    if (!c) return;
    setState({ kind: 'loading' });
    try {
      const res = await apiFetch(`/certificates/verify/${encodeURIComponent(c)}`);
      if (res.status === 404) { setState({ kind: 'notfound', code: c }); return; }
      const json = await res.json();
      if (res.ok && json.success) setState({ kind: 'found', data: json.data });
      else setState({ kind: 'error' });
    } catch {
      setState({ kind: 'error' });
    }
  }, []);

  useEffect(() => {
    // Kode dari QR di sertifikat langsung diperiksa.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initial) { setCode(initial); check(initial); }
  }, [initial, check]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return;
    router.replace(`/verifikasi/?kode=${encodeURIComponent(c)}`, { scroll: false });
    if (c === initial.toUpperCase()) check(c);
  };

  return (
    <>
      <PageHeader
        eyebrow="Verifikasi"
        title="Cek keaslian sertifikat"
        lead="Masukkan nomor sertifikat, atau pindai QR code di pojok kanan bawah sertifikat Amania."
        crumbs={[{ label: 'Verifikasi sertifikat' }]}
      />

      <Container size="narrow" className="py-10 md:py-14">
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Nomor sertifikat</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: AMN-E26-AB12CD"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="h-12 w-full rounded-xl border border-line-strong bg-surface pl-11 pr-4 font-mono text-[15px] uppercase tracking-wide text-ink placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </label>
          <Button type="submit" size="lg" className="h-12 sm:w-40" disabled={state.kind === 'loading' || !code.trim()}>
            {state.kind === 'loading' ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />}Periksa
          </Button>
        </form>

        <div className="mt-8" aria-live="polite">
          {state.kind === 'found' && <Found data={state.data} />}
          {state.kind === 'notfound' && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-900/60 dark:bg-rose-950/30">
              <p className="flex items-center gap-2 font-serif text-xl font-semibold text-rose-800 dark:text-rose-300"><ShieldAlert size={22} />Sertifikat tidak ditemukan</p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-rose-900/80 dark:text-rose-200/80">
                Nomor <span className="break-all font-mono font-semibold">{state.code}</span> tidak terdaftar di Amania. Periksa kembali penulisannya. Jika sertifikat ini diklaim berasal dari Amania, kemungkinan bukan dokumen asli.
              </p>
            </div>
          )}
          {state.kind === 'error' && (
            <p className="rounded-2xl border border-line bg-surface p-6 text-[14.5px] text-ink-2">Server sedang tidak bisa dihubungi. Coba lagi beberapa saat.</p>
          )}
          {state.kind === 'idle' && (
            <p className="text-[14px] leading-relaxed text-ink-3">Nomor sertifikat Amania diawali <span className="font-mono">AMN-</span>. Hasil pemeriksaan menampilkan nama penerima, kegiatan, dan tanggal yang tercatat di sistem kami.</p>
          )}
        </div>
      </Container>
    </>
  );
}

function Found({ data }: { data: Result }) {
  const date = data.date ? fmtDate(data.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : null;
  const issued = data.issued_at ? fmtDate(data.issued_at, { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  return (
    <article className="overflow-hidden rounded-2xl border border-emerald-200 bg-surface dark:border-emerald-900/60">
      <div className="flex items-center gap-3 bg-emerald-50 px-6 py-4 dark:bg-emerald-950/30">
        <BadgeCheck size={26} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
        <div className="min-w-0">
          <p className="font-semibold text-emerald-800 dark:text-emerald-300">Sertifikat asli & terdaftar</p>
          <p className="text-[13px] text-emerald-900/70 dark:text-emerald-200/70">{data.type_label}</p>
        </div>
      </div>
      <div className="p-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-3">Diberikan kepada</p>
        <p className="mt-1 flex items-start gap-2 break-words font-serif text-2xl font-semibold text-ink"><User size={20} className="mt-1.5 shrink-0 text-accent" />{data.name}</p>

        <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-3">{data.type === 'event' ? 'Kegiatan' : 'Kursus'}</p>
        <p className="mt-1 font-serif text-lg font-semibold leading-snug text-ink">
          {data.url ? <Link href={data.url} className="hover:underline">{data.title}</Link> : data.title}
        </p>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5 text-[14px] sm:grid-cols-2">
          {date && <Row icon={<CalendarDays size={15} />} label={data.type === 'event' ? 'Tanggal' : 'Selesai'} value={date} />}
          {data.venue && <Row icon={<MapPin size={15} />} label="Tempat" value={data.venue} />}
          {data.organizer && <Row label={data.type === 'event' ? 'Penyelenggara' : 'Instruktur'} value={data.organizer} />}
          {data.tier && <Row label="Kelas" value={data.tier} />}
          <Row label="Nomor sertifikat" value={<span className="break-all font-mono font-semibold">{data.code}</span>} />
          {issued && <Row label="Diterbitkan" value={issued} />}
        </dl>
      </div>
    </article>
  );
}

function Row({ icon, label, value }: { icon?: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[12.5px] text-ink-3">{icon}{label}</dt>
      <dd className="mt-0.5 font-medium text-ink">{value}</dd>
    </div>
  );
}
