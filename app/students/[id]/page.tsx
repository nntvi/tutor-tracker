import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ScheduleList } from "@/components/schedule-list";
import { SessionList } from "@/components/session-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { parseIdParam } from "@/lib/server/http";
import { listStudentSessions } from "@/lib/server/sessions";
import { getStudent } from "@/lib/server/students";
import { formatDateVi, formatVnd } from "@/lib/students/schema";

export default async function StudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await connection();
  const id = parseIdParam((await params).id);
  const student = id === null ? null : getStudent(id);
  if (!student) notFound();
  const sessions = listStudentSessions(student.id);
  const saved = (await searchParams).saved === "1";

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <p className="text-sm">
        <Link href="/students" className="text-muted-foreground hover:text-foreground">
          ← Danh sách học viên
        </Link>
      </p>

      {saved && (
        <p role="status" className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Đã lưu.
        </p>
      )}

      <header className="flex items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{student.name}</h1>
        <Button asChild variant="outline">
          <Link href={`/students/${student.id}/edit`}>Sửa</Link>
        </Button>
      </header>

      <Card>
        <CardContent>
          <dl className="grid grid-cols-[10rem_1fr] gap-x-4 gap-y-3 text-sm">
            <dt className="text-muted-foreground">Học phí mỗi buổi</dt>
            <dd className="tabular-nums">{formatVnd(student.feePerSession)}</dd>
            <dt className="text-muted-foreground">Ngày bắt đầu</dt>
            <dd>{formatDateVi(student.startDate)}</dd>
            <dt className="text-muted-foreground">Lịch hằng tuần</dt>
            <dd>
              <ScheduleList schedules={student.schedules} />
            </dd>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Buổi học</CardTitle>
          <CardDescription>
            60 buổi gần nhất, mới nhất trước. Mỗi buổi giữ ngày, giờ và học phí tại lúc sinh.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SessionList
            sessions={sessions}
            showDate
            showStudent={false}
            empty="Chưa có buổi nào (buổi được sinh từ ngày bắt đầu đến hôm nay)."
          />
        </CardContent>
      </Card>
    </main>
  );
}
