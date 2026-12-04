import Link from "next/link";
import { CalendarDays, CalendarPlus, Plus, UsersRound, Wallet } from "lucide-react";
import { connection } from "next/server";

import { StudentDialog } from "@/components/student-dialog";
import { Pagination } from "@/components/pagination";
import { getPage } from "@/lib/pagination";
import { Button } from "@/components/ui/button";
import { listStudents } from "@/lib/server/students";
import { formatDateVi, formatVnd, WEEKDAY_LABELS } from "@/lib/students/schema";

export const metadata = { title: "Học viên · Sổ gia sư" };

const avatarColors = [
  "bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-200",
  "bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-200",
  "bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200",
  "bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200",
  "bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-200",
];

const dayColors = [
  "bg-indigo-50 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200",
  "bg-sky-50 dark:bg-sky-950/55 text-sky-800 dark:text-sky-200",
  "bg-teal-50 dark:bg-teal-950/55 text-teal-800 dark:text-teal-200",
  "bg-violet-50 dark:bg-violet-950/55 text-violet-800 dark:text-violet-200",
  "bg-emerald-50 dark:bg-emerald-950/55 text-emerald-800 dark:text-emerald-200",
  "bg-amber-50 dark:bg-amber-950/55 text-amber-900 dark:text-amber-200",
  "bg-rose-50 dark:bg-rose-950/55 text-rose-800 dark:text-rose-200",
];

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await connection();
  const students = listStudents();
  const pageSize = 10;
  const page = getPage((await searchParams).page, students.length, pageSize);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-background">
      <div className="mx-auto flex max-w-[112rem] flex-col gap-6 px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-950 dark:from-indigo-900 via-indigo-900 dark:via-accent to-violet-900 dark:to-indigo-900 px-5 py-6 text-white sm:px-7">
          <div className="flex items-center gap-3">
            <span className="hidden size-12 place-items-center rounded-xl bg-white/15 sm:grid">
              <UsersRound className="size-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">Học viên</h1>
              <p className="mt-1 text-sm text-indigo-100">{students.length} học viên</p>
            </div>
          </div>
          <Button asChild className="min-h-11 border border-white/30">
            <Link href="/students/new"><Plus aria-hidden="true" /> Thêm học viên</Link>
          </Button>
        </header>

        {students.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-indigo-200 dark:border-indigo-800 bg-card p-10 text-center">
            <UsersRound aria-hidden="true" className="mx-auto mb-3 size-8 text-indigo-500 dark:text-indigo-300" />
            <p className="font-medium text-slate-800 dark:text-slate-200">Chưa có học viên.</p>
            <Link href="/students/new" className="mt-2 inline-block text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:underline">
              Thêm học viên đầu tiên
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-border bg-card shadow-sm">
            <table className="w-full min-w-[355px] border-collapse text-left text-sm">
              <caption className="sr-only">Danh sách học viên</caption>
              <thead className="border-b border-indigo-100 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/45 text-xs font-semibold text-indigo-950 dark:text-indigo-100">
                <tr>
                  <th scope="col" className="px-2 py-3 sm:px-5"><span className="inline-flex items-center gap-2"><UsersRound className="hidden size-4 sm:block" aria-hidden="true" />Họ tên</span></th>
                  <th scope="col" className="px-2 py-3 text-right sm:px-4"><span className="inline-flex items-center gap-2"><Wallet className="hidden size-4 sm:block" aria-hidden="true" />Học phí/buổi</span></th>
                  <th scope="col" className="hidden px-4 py-3 md:table-cell"><span className="inline-flex items-center gap-2"><CalendarPlus className="size-4" aria-hidden="true" />Ngày bắt đầu</span></th>
                  <th scope="col" className="px-2 py-3 sm:px-4"><span className="inline-flex items-center gap-2"><CalendarDays className="hidden size-4 sm:block" aria-hidden="true" />Lịch tuần</span></th>
                  <th scope="col" className="relative px-1 py-3 text-right sm:px-5">
                    <span className="sr-only sm:not-sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border">
                {students.slice(page.offset, page.offset + pageSize).map((student) => {
                  const initial = [...student.name.trim()][0]?.toLocaleUpperCase("vi");
                  const profile = `/students/${student.id}`;
                  return (
                    <tr key={student.id} className="align-middle transition-colors odd:bg-card even:bg-slate-50/65 dark:even:bg-background/65 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/45 focus-within:bg-indigo-50/60 dark:focus-within:bg-indigo-950/45">
                      <th scope="row" className="px-2 py-3 font-normal sm:px-5">
                        <Link href={profile} className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-foreground hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline sm:gap-3">
                          <span aria-hidden="true" className={`hidden size-9 shrink-0 place-items-center rounded-xl sm:grid ${avatarColors[student.id % avatarColors.length]}`}>
                            {initial}
                          </span>
                          <span className="[overflow-wrap:anywhere]">{student.name}</span>
                        </Link>
                        <time dateTime={student.startDate} className="mt-1 block text-xs tabular-nums text-slate-600 dark:text-muted-foreground sm:ml-12 md:hidden">
                          {formatDateVi(student.startDate)}
                        </time>
                        {student.stopDate && <span className="mt-1 block text-xs text-muted-foreground sm:ml-12">Ngừng từ {formatDateVi(student.stopDate)}</span>}
                      </th>
                      <td className="whitespace-nowrap px-2 py-3 text-right font-semibold tabular-nums text-emerald-800 dark:text-emerald-200 sm:px-4">
                        {formatVnd(student.feePerSession)}
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 tabular-nums text-slate-600 dark:text-muted-foreground md:table-cell">
                        <time dateTime={student.startDate}>{formatDateVi(student.startDate)}</time>
                      </td>
                      <td className="px-2 py-3 sm:px-4">
                        {student.schedules.length > 0 ? (
                          <ul className="flex flex-wrap gap-1.5">
                            {student.schedules.map((schedule) => (
                              <li key={schedule.id} className={`flex flex-wrap gap-x-1.5 rounded-md px-1.5 py-1 text-xs leading-tight sm:px-2 ${dayColors[schedule.weekday - 1]}`}>
                                <span className="font-semibold">{WEEKDAY_LABELS[schedule.weekday]}</span>
                                <span className="whitespace-nowrap tabular-nums">{schedule.startTime}–{schedule.endTime}</span>
                              </li>
                            ))}
                          </ul>
                        ) : <span className="text-xs text-slate-600 dark:text-muted-foreground">Chưa có lịch</span>}
                      </td>
                      <td className="px-1 py-3 text-right sm:px-5">
                        <StudentDialog student={student} compact />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination {...page} path="/students" />
          </div>
        )}
      </div>
    </main>
  );
}
