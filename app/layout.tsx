import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import AmaniaEventChatbot from "./components/AmaniaEventChatbot";
import BrokenImageGuard from "./components/BrokenImageGuard";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
// Serif untuk judul bergaya editorial/akademik di halaman member.
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-source-serif", display: "swap", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "Amania | Webinar, Kursus & Sumber Belajar Profesional",
  description: "Webinar akademik, kursus online, e-produk, dan artikel untuk dosen, mahasiswa, dan profesional Indonesia.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning di <html> untuk aman dari intervensi ekstensi browser
    <html lang="id" suppressHydrationWarning>
      
      <body 
        className={`${jakarta.className} ${jakarta.variable} ${serif.variable} bg-background text-foreground antialiased min-h-screen`}
        suppressHydrationWarning
      >
        {children}
        <BrokenImageGuard />
        <AmaniaEventChatbot />
      </body>
      
    </html>
  );
}