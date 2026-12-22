"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, Eye, EyeOff, Loader2, Save } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch, AUTH_CHANGED_EVENT } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { Button, Container, PageHeader, Skeleton } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cx } from '@/app/components/ui/format';

type Form = { name: string; email: string; phone: string; bio: string; password: string; password_confirmation: string };
type StoredUser = { name?: string; email?: string; phone?: string | null; bio?: string | null; avatar?: string | null; role?: string };

const inputCls = 'h-11 w-full rounded-xl border border-line bg-paper px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-accent';

function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="text-sm font-medium text-ink">{label}</span>
      <span className="mt-2 block">{children}</span>
      {hint && <span className="mt-1.5 block text-[12.5px] text-ink-3">{hint}</span>}
    </label>
  );
}

function Section({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-line py-10 first:pt-0 last:border-0 md:grid-cols-[16rem_1fr] md:gap-10">
      <div>
        <h2 className="font-serif text-xl font-semibold text-ink">{title}</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-3">{lead}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function ProfilClient() {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [form, setForm] = useState<Form>({ name: '', email: '', phone: '', bio: '', password: '', password_confirmation: '' });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const u: StoredUser | null = JSON.parse(safeStorage.getItem('user') || 'null');
      if (!u) return;
      setUser(u);
      setForm((f) => ({ ...f, name: u.name || '', email: u.email || '', phone: u.phone || '', bio: u.bio || '' }));
    } catch { /* data lokal rusak: biarkan kosong */ }
  }, []);

  const preview = useMemo(() => (avatar ? URL.createObjectURL(avatar) : null), [avatar]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const dirty = !!user && (form.name !== (user.name || '') || form.email !== (user.email || '') || form.phone !== (user.phone || '') || form.bio !== (user.bio || '') || !!form.password || !!avatar);

  const pickAvatar = (f?: File) => {
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(f.type)) { toast.error('Gunakan gambar JPG, PNG, atau WEBP.'); return; }
    if (f.size > 5 * 1024 * 1024) { toast.error('Ukuran foto maksimal 5 MB.'); return; }
    setAvatar(f);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password && form.password !== form.password_confirmation) { toast.error('Konfirmasi kata sandi tidak cocok.'); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('email', form.email);
      fd.append('phone', form.phone);
      fd.append('bio', form.bio);
      if (form.password) { fd.append('password', form.password); fd.append('password_confirmation', form.password_confirmation); }
      if (avatar) fd.append('avatar', avatar);
      const res = await apiFetch('/profile/update', { method: 'POST', body: fd });
      const json = await res.json();
      if (json.success) {
        safeStorage.setItem('user', JSON.stringify(json.data));
        setUser(json.data);
        setAvatar(null);
        setForm((f) => ({ ...f, password: '', password_confirmation: '' }));
        window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
        toast.success('Profil berhasil diperbarui.');
      } else {
        toast.error(json.message || 'Gagal memperbarui profil.');
      }
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return <Container size="narrow" className="py-12"><Skeleton className="h-10 w-64" /><Skeleton className="mt-10 h-72 w-full rounded-2xl" /></Container>;

  return (
    <>
      <PageHeader eyebrow="Profil" title="Pengaturan akun" lead="Data ini dipakai untuk tiket, sertifikat, dan komunikasi dengan Anda. Pastikan nama dan gelar sudah benar." crumbs={[{ label: 'Profil' }]} />

      <Container className="py-10 pb-32 md:py-14">
        <form onSubmit={submit}>
          <Section title="Foto profil" lead="Tampil di header, ulasan, dan papan peringkat.">
            <div className="flex items-center gap-5">
              <button type="button" onClick={() => fileRef.current?.click()} className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-full ring-1 ring-line" aria-label="Ganti foto profil">
                <img src={preview || avatarUrl(user)} onError={avatarFallback(user.name)} alt="" className="h-full w-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-navy/50 text-white opacity-0 transition-opacity group-hover:opacity-100"><Camera size={22} /></span>
              </button>
              <div>
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}><Camera size={14} />Ganti foto</Button>
                <p className="mt-2 text-[12.5px] text-ink-3">JPG, PNG, atau WEBP · maks. 5 MB</p>
                {avatar && <button type="button" onClick={() => setAvatar(null)} className="mt-1 text-[12.5px] font-medium text-red-600 hover:underline">Batalkan</button>}
              </div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { pickAvatar(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
          </Section>

          <Section title="Data diri" lead="Nama ditulis persis seperti yang ingin tercetak di sertifikat, lengkap dengan gelar.">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Nama lengkap & gelar" className="sm:col-span-2"><input required value={form.name} onChange={set('name')} className={inputCls} placeholder="Dr. Nama Lengkap, M.Pd." autoComplete="name" /></Field>
              <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} className={inputCls} autoComplete="email" /></Field>
              <Field label="Nomor WhatsApp" hint="Untuk konfirmasi pembayaran & info event."><input type="tel" value={form.phone} onChange={set('phone')} className={inputCls} placeholder="08xxxxxxxxxx" autoComplete="tel" /></Field>
              <Field label="Bio singkat" className="sm:col-span-2"><textarea value={form.bio} onChange={set('bio')} rows={3} className={cx(inputCls, 'h-auto resize-none py-3')} placeholder="Mis. Dosen Teknik Informatika di Universitas …" /></Field>
            </div>
          </Section>

          <Section title="Kata sandi" lead="Kosongkan bila tidak ingin mengganti kata sandi.">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Kata sandi baru">
                <span className="relative block">
                  <input type={showPw ? 'text' : 'password'} value={form.password} onChange={set('password')} className={cx(inputCls, 'pr-11')} autoComplete="new-password" minLength={8} />
                  <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Sembunyikan' : 'Tampilkan'} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink">{showPw ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </span>
              </Field>
              <Field label="Ulangi kata sandi">
                <input type={showPw ? 'text' : 'password'} value={form.password_confirmation} onChange={set('password_confirmation')} className={cx(inputCls, form.password_confirmation && form.password !== form.password_confirmation && 'border-red-400')} autoComplete="new-password" />
              </Field>
            </div>
          </Section>

          <div data-mobile-buybar="md" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:static md:mt-4 md:border-0 md:bg-transparent md:backdrop-blur-none">
            <div className="mx-auto flex max-w-7xl items-center justify-end gap-3 px-4 py-3 md:px-0 md:py-0">
              <Link href="/support" className="mr-auto hidden text-sm text-ink-3 hover:text-ink md:block">Butuh bantuan?</Link>
              <span className="text-[13px] text-ink-3">{dirty ? 'Ada perubahan belum disimpan' : 'Semua tersimpan'}</span>
              <Button type="submit" disabled={!dirty || saving}>{saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}Simpan</Button>
            </div>
          </div>
        </form>
      </Container>
    </>
  );
}
