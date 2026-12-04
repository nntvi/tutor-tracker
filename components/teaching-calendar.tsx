import Link from "next/link";
import { CalendarDays, CalendarCheck, ChevronLeft, ChevronRight, CircleCheck, CircleMinus, Clock3, CalendarRange } from "lucide-react";

import { CalendarLessonButton } from "@/components/calendar-lesson-button";
import { StudentDialog } from "@/components/student-dialog";
import { Button } from "@/components/ui/button";
import { formatMonthVi, monthRange, shiftMonth } from "@/lib/billing/schema";
import { addDays, isoWeekday, type ReferenceTarget, type Session, type SessionStatus } from "@/lib/sessions/schema";
import { formatDateVi, WEEKDAYS, WEEKDAY_LABELS } from "@/lib/students/schema";

export type CalendarLesson = {
  key: string;
  studentId: number;
  studentName: string;
  date: string;
  startTime: string;
  endTime: string;
  timeUnknown?: boolean;
  session?: Session;
  reference?: ReferenceTarget & { ended: boolean; endTime: string };
  status: SessionStatus | "pending" | "reference";
};

const styles = {
  scheduled: { icon: CalendarDays, label: "Theo lịch", color: "border-indigo-400 bg-indigo-50 dark:bg-indigo-950/45 text-indigo-950 dark:text-indigo-100 hover:bg-indigo-100 dark:hover:bg-indigo-950/80" },
  reference: { icon: CalendarRange, label: "Lịch tham chiếu", color: "border-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/45 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-950/80" },
  pending: { icon: Clock3, label: "Chờ xác nhận", color: "border-red-600 bg-red-50 dark:bg-red-950/55 text-red-950 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-950/80" },
  taught: { icon: CircleCheck, label: "Đã dạy", color: "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/55 text-emerald-950 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/80" },
  absent: { icon: CircleMinus, label: "Nghỉ", color: "border-slate-400 bg-slate-100 dark:bg-muted text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-accent" },
};

export function TeachingCalendar({ month, today, lessons }: {
  month: string;
  today: string;
  lessons: CalendarLesson[];
}) {
  const { from, to } = monthRange(month);
  const days: string[] = [];
  const start = addDays(from, 1 - isoWeekday(from));
  const end = addDays(to, 7 - isoWeekday(to));
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);

  const byDay = new Map<string, CalendarLesson[]>();
  for (const lesson of lessons) {
    const entries = byDay.get(lesson.date) ?? [];
    entries.push(lesson);
    byDay.set(lesson.date, entries);
  }
  for (const entries of byDay.values()) {
    entries.sort((a, b) => a.startTime.localeCompare(b.startTime) || a.studentName.localeCompare(b.studentName, "vi"));
  }

  const pending = lessons.filter((lesson) => lesson.status === "pending");
  const firstPending = pending.reduce<CalendarLesson | undefined>((first, lesson) =>
    !first || `${lesson.date} ${lesson.startTime}` < `${first.date} ${first.startTime}` ? lesson : first, undefined);

  return (
    <section aria-labelledby="calendar-month" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 id="calendar-month" className="text-xl font-semibold text-slate-950 dark:text-foreground">Tháng {formatMonthVi(month)}</h2>
          {firstPending?.session && (
            <Link href={`#buoi-${firstPending.session.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/55 px-2.5 py-1 text-xs font-semibold text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-950/80">
              <Clock3 className="size-4" aria-hidden="true" /> {pending.length} chờ xác nhận
            </Link>
          )}
        </div>
        <div className="flex gap-1.5">
          {month > "2000-01" && (
            <Button asChild variant="outline" size="icon" className="size-11">
              <Link href={`/?month=${shiftMonth(month, -1)}`} aria-label="Tháng trước"><ChevronLeft /></Link>
            </Button>
          )}
          <Button asChild variant="outline" size="sm" className="h-11">
            <Link href="/"><CalendarCheck aria-hidden="true" /> Hôm nay</Link>
          </Button>
          {month < "2100-12" && (
            <Button asChild variant="outline" size="icon" className="size-11">
              <Link href={`/?month=${shiftMonth(month, 1)}`} aria-label="Tháng sau"><ChevronRight /></Link>
            </Button>
          )}
        </div>
      </div>
      <p className="px-4 pb-3 text-xs text-slate-600 dark:text-muted-foreground sm:hidden">Vuốt ngang để xem đủ tuần.</p>
      <div className="overflow-x-auto border-y border-slate-200 dark:border-border" tabIndex={0} role="region" aria-label="Lịch theo ngày">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-7 bg-slate-100/80 dark:bg-muted/80 text-center text-xs font-semibold text-slate-600 dark:text-muted-foreground">
            {WEEKDAYS.map((day) => <div className="border-r border-slate-200 dark:border-border py-2.5 last:border-r-0" key={day}>{WEEKDAY_LABELS[day]}</div>)}
          </div>
          <div className="grid grid-cols-7 auto-rows-fr">
            {days.map((day) => {
              const inMonth = day >= from && day <= to;
              const isToday = day === today;
              return (
                <section key={day} aria-label={formatDateVi(day)} className={`group/day relative min-w-0 min-h-24 border-t border-slate-200 dark:border-border p-1.5 sm:p-2 [&:not(:nth-child(7n))]:border-r ${inMonth ? (isToday ? "bg-indigo-50/45 dark:bg-indigo-950/25" : "bg-card") : "bg-slate-50 dark:bg-background text-slate-400 dark:text-slate-500"}`}>
                  <div className="mb-1.5 flex items-center justify-between gap-1">
                    <time dateTime={day} aria-current={isToday ? "date" : undefined}
                    className={`inline-grid size-7 place-items-center rounded-full text-sm font-medium tabular-nums ${isToday ? "bg-primary text-primary-foreground" : ""}`}>
                    {Number(day.slice(-2))}
                  </time>
                    {inMonth && <StudentDialog initialDate={day} compact />}
                  </div>
                  {inMonth && (
                    <ul className="space-y-1">
                      {byDay.get(day)?.map((lesson) => (
                        <li key={lesson.key}>
                          <CalendarLessonButton
                            studentId={lesson.studentId}
                            studentName={lesson.studentName}
                            date={lesson.date}
                            time={lesson.timeUnknown ? "Chưa ghi giờ" : `${lesson.startTime}–${lesson.endTime}`}
                            status={styles[lesson.status].label}
                            color={styles[lesson.status].color}
                            session={lesson.session}
                            reference={lesson.reference}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      </div>
      {lessons.length === 0 && (
        <p className="px-4 pt-3 text-sm text-slate-600 dark:text-muted-foreground sm:px-5">
          Tháng này chưa có lịch đã lưu. <Link href="/students" className="font-medium text-indigo-700 dark:text-indigo-300 hover:underline">Xem lịch tuần của học viên</Link>
        </p>
      )}
      <ul aria-label="Trạng thái buổi học" className="flex flex-wrap gap-x-4 gap-y-2 px-4 py-3 text-xs text-slate-600 dark:text-muted-foreground sm:px-5">
        {Object.values(styles).map(({ label, icon: Icon, color }) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={`grid size-6 place-items-center rounded-md border ${color}`}><Icon className="size-4" aria-hidden="true" /></span>{label}
          </li>
        ))}
      </ul>
    </section>
  );
}
