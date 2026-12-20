"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';

import AuthShell, { AuthError, AuthField, AuthSuccess, PasswordInput, SubmitButton } from '@/app/components/AuthShell';
import { apiFetch } from '@/app/utils/api';

export default function ResetSandiClient() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token');
  const email = params.get('email');

  const [form, setForm] = useState({ password: '', password_confirmation: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (error) setError(''); setForm((f) => ({ ...f, [e.target.name]: e.target.value })); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.password_confirmation) { setError('Konfirmasi kata sandi tidak cocok.'); return; }
    setLoading(true); setError('');
    try {
      const res = await apiFetch('/reset-password', { method: 'POST', body: JSON.stringify({ email, token, ...form }) });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.dismiss();
        setDone(true);
        setTimeout(() => router.push('/login'), 2000);
      } else {
        setError(data.message || 'Gagal mengubah kata sandi. Tautan mungkin sudah kedaluwarsa.');
        setLoading(false);
      }
    } catch {
      setError('Gagal terhubung ke server.');
      setLoading(false);
    }
  };

  if (!token || !email) {
    return (
      <AuthShell kicker="Pemulihan akun" title="Tautan tidak valid" description="Tautan pemulihan tidak lengkap atau sudah kedaluwarsa. Pastikan Anda membuka tautan lengkap yang dikirim admin, atau minta tautan baru." switchText="Sudah ingat?" switchHref="/login" switchLabel="Masuk">
        <Link href="/lupa-sandi" className="flex h-12 w-full items-center justify-center rounded-xl bg-ink text-[15px] font-semibold text-paper hover:bg-ink/90">Minta tautan baru</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell kicker="Pemulihan akun" title="Buat kata sandi baru" description={<>Untuk akun <span className="font-semibold text-ink">{email}</span>.</>} switchText="Sudah ingat?" switchHref="/login" switchLabel="Masuk">
      <AuthSuccess show={done} title="Kata sandi diperbarui" text="Silakan masuk dengan kata sandi baru Anda." />
      <form onSubmit={submit} className="space-y-5">
        <AuthField label="Kata sandi baru">
          <PasswordInput name="password" value={form.password} onChange={onChange} required minLength={8} autoComplete="new-password" placeholder="Minimal 8 karakter" />
        </AuthField>
        <AuthField label="Ulangi kata sandi">
          <PasswordInput name="password_confirmation" value={form.password_confirmation} onChange={onChange} required minLength={8} autoComplete="new-password" placeholder="Ketik ulang kata sandi" />
        </AuthField>
        <AuthError message={error} />
        <SubmitButton loading={loading}>Simpan kata sandi</SubmitButton>
      </form>
    </AuthShell>
  );
}
