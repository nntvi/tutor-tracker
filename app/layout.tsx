import type { Metadata } from "next";
import Link from "next/link";
import { SessionReminder } from "@/components/session-reminder";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sổ gia sư",
  description: "Theo dõi học viên, buổi học và học phí",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen font-sans">
        <header className="border-b">
          <nav className="mx-auto flex max-w-3xl items-center gap-5 px-4 py-3 text-sm">
            <Link href="/" className="font-semibold">
              Sổ gia sư
            </Link>
            <Link href="/" className="text-muted-foreground hover:text-foreground">
              Tổng quan
            </Link>
            <Link href="/students" className="text-muted-foreground hover:text-foreground">
              Học viên
            </Link>
            <Link href="/fees" className="text-muted-foreground hover:text-foreground">
              Học phí
            </Link>
            <Link href="/backup" className="text-muted-foreground hover:text-foreground">
              Sao lưu
            </Link>
          </nav>
        </header>
        <SessionReminder />
        {children}
      </body>
    </html>
  );
}
