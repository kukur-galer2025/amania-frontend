// Di file: app/my-events/[slug]/page.tsx
import React, { use } from 'react';
import MyEventDetailClient from './MyEventDetailClient';
import AuthGate from '@/app/components/AuthGate';

export default function MyEventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
 // 🔥 SOLUSI BUG MUTER-MUTER: Gunakan React.use() untuk mengambil slug
 const resolvedParams = use(params);
 return <AuthGate feature="Event Saya" icon="ticket" description="Buka tautan kelas, materi, dan sertifikat dari program yang Anda ikuti."><MyEventDetailClient slug={resolvedParams.slug} /></AuthGate>;
}