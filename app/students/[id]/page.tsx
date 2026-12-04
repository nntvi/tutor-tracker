import Link from "next/link";
import { ArrowLeft, CalendarDays, Wallet } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Pagination } from "@/components/pagination";
import { ScheduleList } from "@/components/schedule-list";
import { SessionActions } from "@/components/session-actions";
import { StatusBadge } from "@/components/session-list";
import { StudentStopDialog } from "@/components/student-stop-dialog";
import { localNow } from "@/lib/sessions/schema";
import { StudentDialog } from "@/components/student-dialog";
import { parseIdParam } from "@/lib/server/http";
import { listStudentSessions } from "@/lib/server/sessions";
import { getStudent } from "@/lib/server/students";
import { formatDateVi, formatVnd } from "@/lib/students/schema";

export default async function StudentPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; page?: string }>;
}) {
  await connection();
  const id = parseIdParam((await params).id);
  const student = id === null ? null : getStudent(id);
  if (!student) notFound();
  const query = await searchParams;
  const { sessions, page, total } = listStudentSessions(student.id, query.page);

  return (
    <main className="mx-auto flex max-w-[112rem] flex-col gap-3 px-4 py-5 sm:px-8 lg:px-10">
      <Link href="/students" className="inline-flex w-fit items-center gap-2 text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> Danh sách học viên
      </Link>
      {query.saved === "1" && <p role="status" className="text-sm font-medium text-emerald-800 dark:text-emerald-200">Đã lưu.</p>}
      <header className="rounded-xl border bg-card px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight [overflow-wrap:anywhere]">{student.name}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <strong className="inline-flex items-center gap-1.5 tabular-nums text-foreground">
                <Wallet className="size-4 text-primary" aria-hidden="true" /> {formatVnd(student.feePerSession)} / buổi
              </strong>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4 text-primary" aria-hidden="true" /> Bắt đầu {formatDateVi(student.startDate)}
              </span>
              {student.stopDate && <strong>Ngừng học từ {formatDateVi(student.stopDate)}</strong>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StudentDialog student={student} />
            {!student.stopDate && <StudentStopDialog id={student.id} name={student.name} startDate={student.startDate} today={localNow().date} />}
          </div>
        </div>
        <div className="mt-2 border-t pt-2">
          <ScheduleList schedules={student.schedules} />
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200 dark:border-border bg-card">
        <h2 className="border-b px-4 py-3 text-lg font-semibold">Buổi học <span className="text-sm font-normal text-slate-600 dark:text-muted-foreground">({total})</span></h2>
        {sessions.length === 0 ? (
          <p className="px-4 py-5 text-slate-600 dark:text-muted-foreground">Chưa có buổi học.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[550px] border-collapse text-left text-sm">
              <thead className="bg-indigo-50 dark:bg-indigo-950/45 text-xs text-indigo-950 dark:text-indigo-100">
                <tr>
                  {["Ngày", "Giờ", "Học phí", "Trạng thái", "Xác nhận"].map((label) => (
                    <th scope="col" className="px-4 py-3" key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border">
                {sessions.map((session) => (
                  <tr key={session.id} className="even:bg-slate-50 dark:even:bg-background">
                    <th scope="row" className="whitespace-nowrap px-4 py-2 font-medium tabular-nums">{formatDateVi(session.date)}</th>
                    <td className="whitespace-nowrap px-4 py-2">{session.timeUnknown ? "Chưa ghi giờ" : `${session.startTime}–${session.endTime}`}</td>
                    <td className="whitespace-nowrap px-4 py-2 tabular-nums">{formatVnd(session.fee)}</td>
                    <td className="px-4 py-2">
                      <StatusBadge s={session} />
                      {session.absenceReason && <p className="mt-1 text-xs text-slate-600 dark:text-muted-foreground">{session.absenceReason}</p>}
                    </td>
                    <td className="px-4 py-2"><SessionActions sessionId={session.id} status={session.status} ended={session.ended} endTime={session.endTime} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination {...page} path={`/students/${student.id}`} />
      </section>
    </main>
  );
}
