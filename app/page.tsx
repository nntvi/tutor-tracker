import Link from "next/link";
import { connection } from "next/server";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FeeSummaryTable } from "@/components/fee-summary-table";
import { SessionList } from "@/components/session-list";
import { formatMonthVi } from "@/lib/billing/schema";
import { getMonthToDateSummary } from "@/lib/server/billing";
import { getDbPath } from "@/lib/server/db";
import { getSessionOverview } from "@/lib/server/sessions";
import { listStudents } from "@/lib/server/students";
import { isoWeekday } from "@/lib/sessions/schema";
import { WEEKDAYS, WEEKDAY_LABELS, formatDateVi, type Weekday } from "@/lib/students/schema";

export default async function Home() {
  await connection();
  const overview = getSessionOverview();
  const students = listStudents();
  const fees = getMonthToDateSummary();

  const week = WEEKDAYS.map((d) => ({
    weekday: d,
    items: students
      .flatMap((st) =>
        st.schedules
          .filter((s) => s.weekday === d)
          .map((s) => ({ ...s, studentId: st.id, studentName: st.name })),
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
  })).filter((d) => d.items.length > 0);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tổng quan</h1>
          <p className="text-muted-foreground text-sm">
            {students.length === 0
              ? "Chưa có học viên nào."
              : `${students.length} học viên đang theo dõi.`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/students">Danh sách học viên</Link>
          </Button>
          <Button asChild>
            <Link href="/students/new">Thêm học viên</Link>
          </Button>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>
            Hôm nay · {WEEKDAY_LABELS[isoWeekday(overview.now.date) as Weekday]},{" "}
            {formatDateVi(overview.now.date)}
          </CardTitle>
          <CardDescription>
            Buổi sinh từ lịch tuần (giờ Việt Nam). Xác nhận được sau giờ kết thúc.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SessionList sessions={overview.today} showStudent empty="Hôm nay không có buổi nào." />
        </CardContent>
      </Card>

      <Card id="cho-xac-nhan" className="scroll-mt-4">
        <CardHeader>
          <CardTitle>
            Chờ xác nhận
            {overview.pending.length > 0 && (
              <span className="ml-2 rounded-md bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
                {overview.pending.length}
              </span>
            )}
          </CardTitle>
          <CardDescription>
            Buổi đã qua giờ kết thúc nhưng chưa chọn “Đã dạy” hoặc “Nghỉ”, kể cả các ngày trước.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SessionList
            sessions={overview.pending}
            showDate
            showStudent
            empty="Không còn buổi nào chờ xác nhận."
          />
        </CardContent>
      </Card>

      <Card data-fee-mtd>
        <CardHeader>
          <CardTitle>Học phí tháng {formatMonthVi(fees.month)}</CardTitle>
          <CardDescription>
            Từ {formatDateVi(fees.from)} đến hôm nay {formatDateVi(fees.today)}, chỉ tính buổi
            “Đã dạy”.{" "}
            <Link href="/fees" className="underline underline-offset-4">
              Xem theo tháng
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FeeSummaryTable
            summary={fees}
            empty="Từ đầu tháng đến hôm nay chưa có buổi nào được xác nhận “Đã dạy”."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lịch trong tuần</CardTitle>
          <CardDescription>Tổng hợp từ lịch cố định của học viên.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm">
          {week.length === 0 ? (
            <p className="text-muted-foreground">
              Chưa có lịch.{" "}
              <Link href="/students/new" className="underline underline-offset-4">
                Thêm học viên đầu tiên
              </Link>
              .
            </p>
          ) : (
            <dl className="flex flex-col gap-3">
              {week.map((d) => (
                <div key={d.weekday} className="grid grid-cols-[6rem_1fr] gap-2">
                  <dt className="font-medium">{WEEKDAY_LABELS[d.weekday]}</dt>
                  <dd className="flex flex-col gap-1">
                    {d.items.map((it) => (
                      <Link
                        key={it.id}
                        href={`/students/${it.studentId}`}
                        className="hover:underline"
                      >
                        <span className="text-muted-foreground tabular-nums">
                          {it.startTime}–{it.endTime}
                        </span>{" "}
                        {it.studentName}
                      </Link>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-xs break-all">
        Dữ liệu lưu tại: <code>{getDbPath()}</code>
      </p>
    </main>
  );
}
