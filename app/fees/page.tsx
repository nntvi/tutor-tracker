import { CalendarDays, Calculator, CalendarRange, ChevronLeft, ChevronRight, ClipboardCheck, Wallet } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";

import { FeeForecast } from "@/components/fee-forecast";
import { FeeSummaryTable } from "@/components/fee-summary-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMonthVi, monthOf, monthRange, parseMonth, shiftMonth } from "@/lib/billing/schema";
import { getFeeSummary } from "@/lib/server/billing";
import { localNow } from "@/lib/sessions/schema";
import { listStudents } from "@/lib/server/students";
import { formatDateVi, formatVnd, isValidDate } from "@/lib/students/schema";

export const metadata = { title: "Học phí · Sổ gia sư" };

export default async function FeesPage({ searchParams }: {
  searchParams: Promise<{ month?: string; view?: string; from?: string; to?: string }>;
}) {
  await connection();
  const { month: requested, view, from, to } = await searchParams;
  const today = localNow().date;
  const currentMonth = monthOf(today);
  const month = parseMonth(requested) ?? currentMonth;
  const isCurrent = month === currentMonth;
  const forecast = view === "forecast";
  const hasRange = from !== undefined || to !== undefined;
  const range = typeof from === "string" && typeof to === "string" && isValidDate(from) && isValidDate(to) && from <= to
    ? { from, to }
    : null;
  const fallback = monthRange(month);
  const period = range ?? fallback;
  const summary = forecast ? null : getFeeSummary(period.from, period.to);
  const reportQuery = range ? `from=${range.from}&to=${range.to}` : `month=${month}`;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-background">
      <div className="mx-auto flex max-w-[112rem] flex-col gap-5 px-4 py-6 sm:px-8 lg:px-10">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-950 dark:from-indigo-900 to-violet-900 dark:to-accent px-5 py-5 text-white sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/15"><Wallet className="size-6" aria-hidden="true" /></span>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">Học phí</h1>
              <p className="text-sm text-indigo-100">{forecast ? "Ước tính nếu dạy đủ theo lịch" : "Theo dõi các buổi đã dạy"}</p>
            </div>
          </div>
          <nav aria-label="Chế độ học phí" className="flex flex-wrap gap-1.5 rounded-xl bg-white/10 p-1.5">
            <Link href={`/fees?${reportQuery}`} aria-current={!forecast ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${!forecast ? "bg-card text-indigo-950 dark:text-indigo-100 hover:bg-indigo-100 dark:hover:bg-accent" : "hover:bg-white/15"}`}>
              <Wallet className="size-4" aria-hidden="true" /> Thực tế
            </Link>
            <Link href={`/fees?${reportQuery}&view=forecast`} aria-current={forecast ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${forecast ? "bg-card text-indigo-950 dark:text-indigo-100 hover:bg-indigo-100 dark:hover:bg-accent" : "hover:bg-white/15"}`}>
              <Calculator className="size-4" aria-hidden="true" /> Dự tính
            </Link>
          </nav>
        </header>

        {forecast ? (
          <FeeForecast students={listStudents()} initialMonth={month < currentMonth ? currentMonth : month} today={today} />
        ) : summary && (
          <>
            <form method="get" className="flex flex-wrap items-center gap-2" aria-label="Chọn tháng">
              {month > "2000-01" && <Button asChild variant="outline" size="icon" className="size-11">
                <Link href={`/fees?month=${shiftMonth(month, -1)}`} aria-label="Tháng trước"><ChevronLeft /></Link>
              </Button>}
              <Input type="month" name="month" defaultValue={month} min="2000-01" max="2100-12"
                className="h-11 w-44" aria-label="Tháng" required />
              <Button type="submit" className="h-11">Xem</Button>
              {month < "2100-12" && <Button asChild variant="outline" size="icon" className="size-11">
                <Link href={`/fees?month=${shiftMonth(month, 1)}`} aria-label="Tháng sau"><ChevronRight /></Link>
              </Button>}
              {!isCurrent && <Button asChild variant="ghost"><Link href="/fees">Tháng này</Link></Button>}
            </form>
            <details open={hasRange} className="rounded-xl border bg-card px-4 py-3">
              <summary className="cursor-pointer font-semibold text-primary hover:text-primary-hover hover:underline">
                <span className="inline-flex items-center gap-2"><CalendarRange className="size-4" aria-hidden="true" /> Tính theo khoảng ngày</span>
              </summary>
              <form method="get" className="mt-3 flex flex-wrap items-end gap-3" aria-label="Tổng kết theo khoảng ngày">
                <label className="grid gap-1.5 text-sm">Từ ngày
                  <Input type="date" name="from" defaultValue={typeof from === "string" ? from : fallback.from} min="2000-01-01" max="2100-12-31" className="h-11 w-44" required />
                </label>
                <label className="grid gap-1.5 text-sm">Đến ngày
                  <Input type="date" name="to" defaultValue={typeof to === "string" ? to : fallback.to} min="2000-01-01" max="2100-12-31" className="h-11 w-44" required />
                </label>
                <Button type="submit" className="h-11">Tổng kết</Button>
              </form>
              {hasRange && !range && <p role="alert" className="mt-2 text-sm text-destructive">Chọn đủ hai ngày và đặt ngày kết thúc từ ngày bắt đầu trở đi.</p>}
            </details>
            {requested && !parseMonth(requested) && <p role="alert" className="text-rose-700 dark:text-rose-200">Tháng đã chọn không hợp lệ. Đang hiển thị tháng này.</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-100 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/55 px-4 py-4">
                <p className="flex items-center gap-2 font-medium text-emerald-900 dark:text-emerald-200"><Wallet className="size-5" aria-hidden="true" /> Học phí đã dạy</p>
                <p className="mt-1 text-3xl font-bold text-emerald-950 dark:text-emerald-200 tabular-nums">{formatVnd(summary.total)}</p>
              </div>
              <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/45 px-4 py-4">
                <p className="flex items-center gap-2 font-medium text-indigo-900 dark:text-indigo-100"><ClipboardCheck className="size-5" aria-hidden="true" /> Buổi đã dạy</p>
                <p className="mt-1 text-3xl font-bold text-indigo-950 dark:text-indigo-100 tabular-nums">{summary.sessions}</p>
              </div>
            </div>
            <section className="overflow-hidden rounded-2xl border border-slate-200 dark:border-border bg-card shadow-sm">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
                <h2 className="text-lg font-semibold">{range ? "Theo học viên" : `Theo học viên · ${formatMonthVi(month)}`}</h2>
                <p className="flex items-center gap-2 text-sm text-slate-600 dark:text-muted-foreground">
                  <CalendarDays className="size-4" aria-hidden="true" /> {formatDateVi(summary.from)} – {formatDateVi(summary.to)}
                </p>
              </header>
              <div className="overflow-x-auto px-4 py-3 sm:px-5">
                <FeeSummaryTable summary={summary} parentLessons={summary.lessonsByStudent} empty="Khoảng ngày này chưa có buổi nào được xác nhận “Đã dạy”." />
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
