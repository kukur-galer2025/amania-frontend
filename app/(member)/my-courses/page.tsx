import { Metadata } from 'next';
import MyCoursesClient from './MyCoursesClient';
import AuthGate from '@/app/components/AuthGate';

export const metadata: Metadata = {
 title: 'Kursus Saya | Amania',
 description: 'Lihat dan lanjutkan kursus online yang sudah Anda miliki di Amania.',
};

export default function MyCoursesPage() {
 return <AuthGate feature="Kursus Saya" icon="course" description="Lanjutkan belajar dari materi terakhir dan pantau progres semua kursus Anda."><MyCoursesClient /></AuthGate>;
}
