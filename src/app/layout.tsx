import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });

export const metadata: Metadata = {
  title: "QuickImg — Optimize images instantly",
  description:
    "Compress, resize, and convert images in seconds. No Photoshop. No bloat. Just drag, drop, and download.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full bg-white font-sans">{children}<Analytics /></body>
    </html>
  );
}
