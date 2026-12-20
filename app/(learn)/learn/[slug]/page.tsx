import LearnClient from './LearnClient';
import AuthGate from '@/app/components/AuthGate';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return {
    title: `Belajar: ${slug.replace(/-/g, ' ')} | Amania`,
    description: `Halaman belajar kursus ${slug.replace(/-/g, ' ')} di Amania.`,
  };
}

export default function LearnPage() {
  return <AuthGate feature="Ruang Kursus" icon="course" description="Masuk untuk melanjutkan belajar dan menyimpan progres kursus Anda."><LearnClient /></AuthGate>;
}
