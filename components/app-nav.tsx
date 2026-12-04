"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CloudDownload, GraduationCap, UsersRound, Wallet } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "/", label: "Lịch dạy", icon: CalendarDays },
  { href: "/students", label: "Học viên", icon: UsersRound },
  { href: "/fees", label: "Học phí", icon: Wallet },
  { href: "/backup", label: "Sao lưu", icon: CloudDownload },
];

export function AppNav() {
  const pathname = usePathname();
  return (
    <header className="border-b border-indigo-100 dark:border-indigo-900/60 bg-card">
      <div className="mx-auto flex max-w-[112rem] flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-8 lg:px-10">
        <Link href="/" className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-950 dark:text-foreground">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className="size-5" aria-hidden="true" />
          </span>
          Sổ gia sư
        </Link>
        <nav aria-label="Điều hướng chính" className="order-last flex w-full flex-wrap gap-1.5 sm:order-none sm:w-auto">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition-colors sm:gap-2 sm:px-3.5 sm:text-base ${active ? "bg-indigo-100 dark:bg-button-soft text-indigo-900 dark:text-indigo-100 hover:bg-indigo-200 dark:hover:bg-accent" : "text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/45 hover:text-indigo-900 dark:hover:text-indigo-100"}`}
              >
                <Icon className="size-[1.125rem] shrink-0" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
