import type { Metadata } from "next";
import { AppNav } from "@/components/app-nav";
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
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('tutor-tracker-theme')==='dark')document.documentElement.classList.add('dark')}catch{}" }} />
      </head>
      <body className="min-h-screen font-sans">
        <AppNav />
        <SessionReminder />
        {children}
      </body>
    </html>
  );
}
