"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useGoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';

import AuthShell, { AuthError, AuthField, AuthSuccess, GoogleButton, OrDivider, PasswordInput, SubmitButton, authInputCls } from '@/app/components/AuthShell';
import { apiFetch } from '@/app/utils/api';
import { consumeRedirect } from '@/app/utils/authRedirect';
import { safeStorage } from '@/app/utils/safeStorage';

type AuthUser = { name?: string };

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) s++;
  return s;
}
const STRENGTH = ['Terlalu pendek', 'Lemah', 'Cukup', 'Baik', 'Kuat'];

export default function RegisterClient() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', password_confirmation: '' });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<string | null>(null);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (error) setError(''); setForm((f) => ({ ...f, [e.target.name]: e.target.value })); };

  const finish = (token: string, user: AuthUser) => {
    safeStorage.setItem('token', token);
    safeStorage.setItem('user', JSON.stringify(user));
    toast.dismiss();
    setDone(user.name?.split(' ')[0] || '');
    setTimeout(() => router.push(consumeRedirect()), 1200);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.password_confirmation) { setError('Konfirmasi kata sandi tidak cocok.'); return; }
    setLoading(true); setError('');
    try {
      const res = await apiFetch('/register', { method: 'POST', body: JSON.stringify(form) });
      const data = await res.json();
      if (res.ok && data.success) finish(data.data.token, data.data.user);
      else { setError(data.message || 'Pendaftaran gagal.'); setLoading(false); }
    } catch {
      setError('Gagal terhubung ke server.');
      setLoading(false);
    }
  };

  const google = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setGoogleLoading(true); setError('');
      try {
        const res = await apiFetch('/auth/google', { method: 'POST', body: JSON.stringify({ token: tokenResponse.access_token }) });
        const json = await res.json();
        if (res.ok && json.success) finish(json.data.token, json.data.user);
        else { setError(json.message || 'Pendaftaran dengan Google gagal.'); setGoogleLoading(false); }
      } catch {
        setError('Koneksi ke server terputus. Silakan coba lagi.');
        setGoogleLoading(false);
      }
    },
    onError: () => { setGoogleLoading(false); setError('Proses Google dibatalkan.'); },
  });

  const s = form.password ? strength(form.password) : -1;
  const mismatch = !!form.password_confirmation && form.password !== form.password_confirmation;

  return (
    <AuthShell kicker="Daftar" title="Buat akun Amania" description="Gratis. Satu akun untuk event, kursus, e-produk, dan sertifikat Anda." switchText="Sudah punya akun?" switchHref="/login" switchLabel="Masuk">
      <AuthSuccess show={done !== null} title={done ? `Selamat datang, ${done}!` : 'Akun berhasil dibuat'} text="Akun Anda siap. Mengalihkan…" />

      <GoogleButton onClick={() => google()} loading={googleLoading} label="Daftar dengan Google" />
      <OrDivider />

      <form onSubmit={submit} className="space-y-5">
        <AuthField label="Nama lengkap & gelar" hint="Ditulis persis seperti yang ingin tercetak di sertifikat.">
          <input name="name" value={form.name} onChange={onChange} required autoComplete="name" placeholder="Dr. Nama Lengkap, M.Pd." className={authInputCls} />
        </AuthField>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AuthField label="Email">
            <input type="email" name="email" value={form.email} onChange={onChange} required autoComplete="email" placeholder="nama@kampus.ac.id" className={authInputCls} />
          </AuthField>
          <AuthField label="Nomor WhatsApp">
            <input type="tel" name="phone" value={form.phone} onChange={onChange} required autoComplete="tel" inputMode="tel" placeholder="08xxxxxxxxxx" className={authInputCls} />
          </AuthField>
        </div>
        <AuthField label="Kata sandi">
          <PasswordInput name="password" value={form.password} onChange={onChange} required minLength={8} autoComplete="new-password" placeholder="Minimal 8 karakter" />
          {s >= 0 && (
            <span className="mt-2.5 flex items-center gap-3">
              <span className="grid flex-1 grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((i) => <span key={i} className={`h-1 rounded-full ${i <= s ? (s <= 1 ? 'bg-rose-500' : s === 2 ? 'bg-amber-500' : 'bg-emerald-500') : 'bg-line'}`} />)}
              </span>
              <span className="w-24 text-right text-[12px] text-ink-3">{STRENGTH[s]}</span>
            </span>
          )}
        </AuthField>
        <AuthField label="Ulangi kata sandi" hint={mismatch ? 'Kata sandi belum sama.' : undefined}>
          <PasswordInput name="password_confirmation" value={form.password_confirmation} onChange={onChange} required minLength={8} autoComplete="new-password" placeholder="Ketik ulang kata sandi" />
        </AuthField>
        <AuthError message={error} />
        <SubmitButton loading={loading} disabled={mismatch}>Buat akun</SubmitButton>
        <p className="text-center text-[12.5px] leading-relaxed text-ink-3">
          Dengan mendaftar, Anda menyetujui <Link href="/syarat-ketentuan" className="text-ink underline underline-offset-2">Syarat &amp; Ketentuan</Link> dan <Link href="/kebijakan-privasi" className="text-ink underline underline-offset-2">Kebijakan Privasi</Link> Amania.
        </p>
      </form>
    </AuthShell>
  );
}
