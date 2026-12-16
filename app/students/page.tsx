import Link from "next/link";
import { Plus, UsersRound } from "lucide-react";
import { connection } from "next/server";

import { StudentDialog } from "@/components/student-dialog";
import { Pagination } from "@/components/pagination";
import { getPage } from "@/lib/pagination";
import { Button } from "@/components/ui/button";
import { listStudents } from "@/lib/server/students";
import { formatDateVi, formatVnd, WEEKDAY_LABELS } from "@/lib/students/schema";

export const metadata = { title: "Học viên · Sổ gia sư" };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await connection();
  const students = listStudents();
  const pageSize = 10;
  const page = getPage((await searchParams).page, students.length, pageSize);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background">
      <div className="mx-auto flex max-w-[112rem] flex-col gap-6 px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Học viên</h1>
            <p className="mt-1 text-sm text-muted-foreground">{students.length} học viên</p>
          </div>
          <Button asChild className="min-h-11">
            <Link href="/students/new"><Plus aria-hidden="true" /> Thêm học viên</Link>
          </Button>
        </header>

        {students.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
            <UsersRound aria-hidden="true" className="mx-auto mb-3 size-8 text-muted-foreground" />
            <p className="font-medium text-foreground">Chưa có học viên.</p>
            <Link href="/students/new" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
              Thêm học viên đầu tiên
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[355px] border-collapse text-left text-sm">
              <caption className="sr-only">Danh sách học viên</caption>
              <thead className="border-b border-border bg-muted text-xs font-semibold text-muted-foreground">
                <tr>
                  <th scope="col" className="px-2 py-3 sm:px-5">Họ tên</th>
                  <th scope="col" className="px-2 py-3 text-right sm:px-4">Học phí/buổi</th>
                  <th scope="col" className="hidden px-4 py-3 md:table-cell">Ngày bắt đầu</th>
                  <th scope="col" className="px-2 py-3 sm:px-4">Lịch tuần</th>
                  <th scope="col" className="relative px-1 py-3 text-right sm:px-5">
                    <span className="sr-only sm:not-sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.slice(page.offset, page.offset + pageSize).map((student) => {
                                  const profile = `/students/${student.id}`;
                  return (
                    <tr key={student.id} className="align-middle transition-colors hover:bg-muted/60 focus-within:bg-muted/60">
                      <th scope="row" className="px-2 py-3 font-normal sm:px-5">
                        <Link href={profile} className="inline-flex items-center gap-2 font-semibold text-foreground hover:text-clay-700 dark:hover:text-clay-300 hover:underline sm:gap-3">
                          <span className="[overflow-wrap:anywhere]">{student.name}</span>
                        </Link>
                        <time dateTime={student.startDate} className="mt-1 block text-xs tabular-nums text-muted-foreground md:hidden">
                          {formatDateVi(student.startDate)}
                        </time>
                        {student.stopDate && <span className="mt-1 block text-xs text-muted-foreground">Ngừng từ {formatDateVi(student.stopDate)}</span>}
                      </th>
                      <td className="whitespace-nowrap px-2 py-3 text-right font-semibold tabular-nums text-foreground sm:px-4">
                        {formatVnd(student.feePerSession)}
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 tabular-nums text-muted-foreground md:table-cell">
                        <time dateTime={student.startDate}>{formatDateVi(student.startDate)}</time>
                      </td>
                      <td className="px-2 py-3 sm:px-4">
                        {student.schedules.length > 0 ? (
                          <ul className="flex flex-wrap gap-1.5">
                            {student.schedules.map((schedule) => (
                              <li key={schedule.id} className={`flex flex-wrap gap-x-1.5 rounded-md px-1.5 py-1 text-xs leading-tight sm:px-2 bg-muted text-foreground`}>
                                <span className="font-semibold">{WEEKDAY_LABELS[schedule.weekday]}</span>
                                <span className="whitespace-nowrap tabular-nums">{schedule.startTime}–{schedule.endTime}</span>
                              </li>
                            ))}
                          </ul>
                        ) : <span className="text-xs text-muted-foreground">Chưa có lịch</span>}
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
