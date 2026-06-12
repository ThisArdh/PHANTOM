import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pantau Toilet Masjid",
  description:
    "Pemantauan kebersihan toilet masjid: bau, pemakaian, air tandon, dan baterai node — real-time.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-100 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
