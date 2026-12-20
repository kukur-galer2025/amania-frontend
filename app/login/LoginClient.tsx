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

type AuthUser = { role?: string; name?: string };

export default function LoginClient() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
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
    // Pengelola (superadmin/creator) diarahkan ke panel admin.
    const target = user.role === 'superadmin' || user.role === 'creator' ? '/admin/dashboard' : consumeRedirect();
    setTimeout(() => router.push(target), 1200);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await apiFetch('/login', { method: 'POST', body: JSON.stringify(form) });
      const data = await res.json();
      if (res.ok && data.success) finish(data.data.token, data.data.user);
      else { setError(data.message || 'Email atau kata sandi salah.'); setLoading(false); }
    } catch {
      setError('Gagal terhubung ke server. Periksa koneksi internet Anda.');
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
        else { setError(json.message || 'Masuk dengan Google gagal. Silakan gunakan email.'); setGoogleLoading(false); }
      } catch {
        setError('Koneksi ke server terputus. Silakan coba lagi.');
        setGoogleLoading(false);
      }
    },
    onError: () => { setGoogleLoading(false); setError('Masuk dengan Google dibatalkan.'); },
  });

  return (
    <AuthShell kicker="Masuk" title="Selamat datang kembali" description="Masuk untuk membuka tiket, kursus, dan koleksi e-produk Anda." switchText="Belum punya akun?" switchHref="/register" switchLabel="Daftar gratis">
      <AuthSuccess show={done !== null} title={done ? `Halo, ${done}!` : 'Berhasil masuk'} text="Sebentar, kami menyiapkan halaman Anda…" />

      <GoogleButton onClick={() => google()} loading={googleLoading} label="Masuk dengan Google" />
      <OrDivider />

      <form onSubmit={submit} className="space-y-5">
        <AuthField label="Email">
          <input type="email" name="email" value={form.email} onChange={onChange} required autoComplete="email" placeholder="nama@kampus.ac.id" className={authInputCls} />
        </AuthField>
        <AuthField label="Kata sandi" aside={<Link href="/lupa-sandi" className="text-[13px] font-medium text-ink-3 hover:text-ink">Lupa sandi?</Link>}>
          <PasswordInput name="password" value={form.password} onChange={onChange} required autoComplete="current-password" placeholder="••••••••" />
        </AuthField>
        <AuthError message={error} />
        <SubmitButton loading={loading}>Masuk</SubmitButton>
      </form>

      <p className="mt-8 text-center text-[13.5px] text-ink-3">
        Belum punya akun? <Link href="/register" className="font-semibold text-ink hover:underline">Daftar gratis</Link>
      </p>
    </AuthShell>
  );
}
