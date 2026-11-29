import Link from "next/link";
import { connection } from "next/server";

import { ScheduleList } from "@/components/schedule-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listStudents } from "@/lib/server/students";
import { formatDateVi, formatVnd } from "@/lib/students/schema";

export const metadata = { title: "Học viên · Sổ gia sư" };

export default async function StudentsPage() {
  await connection();
  const students = listStudents();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Học viên</h1>
          <p className="text-muted-foreground text-sm">{students.length} học viên</p>
        </div>
        <Button asChild>
          <Link href="/students/new">Thêm học viên</Link>
        </Button>
      </header>

      {students.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground text-sm">
            Chưa có học viên.{" "}
            <Link href="/students/new" className="text-foreground underline underline-offset-4">
              Thêm học viên đầu tiên
            </Link>
            .
          </CardContent>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {students.map((s) => (
            <li key={s.id}>
              <Card className="gap-3 py-4">
                <CardContent className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link href={`/students/${s.id}`} className="font-medium hover:underline">
                      {s.name}
                    </Link>
                    <span className="text-sm tabular-nums">
                      {formatVnd(s.feePerSession)}
                      <span className="text-muted-foreground"> / buổi</span>
                    </span>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    Bắt đầu {formatDateVi(s.startDate)}
                  </p>
                  <ScheduleList schedules={s.schedules} />
                  <div className="flex gap-3 text-sm">
                    <Link href={`/students/${s.id}`} className="underline underline-offset-4">
                      Xem
                    </Link>
                    <Link href={`/students/${s.id}/edit`} className="underline underline-offset-4">
                      Sửa
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
