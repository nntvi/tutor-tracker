import Link from "next/link";
import { CalendarDays, CalendarCheck, ChevronLeft, ChevronRight, CircleCheck, CircleMinus, Clock3, CalendarRange } from "lucide-react";

import { CalendarLessonButton } from "@/components/calendar-lesson-button";
import { ConfirmAllPending } from "@/components/confirm-all-pending";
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
  scheduled: { icon: CalendarDays, label: "Theo lịch", color: "border-clay-200 bg-clay-50 text-clay-900 hover:bg-clay-100 dark:border-clay-400/30 dark:bg-clay-400/10 dark:text-clay-100 dark:hover:bg-clay-400/20" },
  reference: { icon: CalendarRange, label: "Lịch cũ", color: "border-dashed border-stone-300 bg-transparent text-stone-700 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-accent" },
  pending: { icon: Clock3, label: "Chờ xác nhận", color: "border-amber-800/30 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-400/25 dark:bg-amber-400/[0.07] dark:text-amber-100 dark:hover:bg-amber-400/15" },
  taught: { icon: CircleCheck, label: "Đã dạy", color: "border-moss-200 bg-moss-50 text-moss-900 hover:bg-moss-100 dark:border-moss-400/30 dark:bg-moss-400/10 dark:text-moss-100 dark:hover:bg-moss-400/20" },
  absent: { icon: CircleMinus, label: "Nghỉ", color: "border-stone-300 bg-stone-100 text-stone-600 hover:bg-stone-200 dark:border-stone-600 dark:bg-muted dark:text-stone-300 dark:hover:bg-accent" },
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

  return (
    <section aria-labelledby="calendar-month" className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 id="calendar-month" className="text-2xl font-semibold tracking-tight text-foreground"><span className="sr-only">Lịch dạy, </span>Tháng {formatMonthVi(month)}</h1>
          <p className="text-sm text-muted-foreground">Hôm nay, {formatDateVi(today)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 max-sm:w-full">
          <ConfirmAllPending ids={lessons.filter((lesson) => lesson.status === "pending" && lesson.session).map((lesson) => lesson.session!.id)} />
          <StudentDialog />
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
      </div>
      <ol aria-label="Buổi học theo ngày" className="divide-y divide-border border-y border-border sm:hidden">
        {days.filter((day) => day >= from && day <= to && (byDay.has(day) || day === today)).map((day) => (
          <li key={day} className={`flex gap-3 px-4 py-3 ${day === today ? "bg-clay-50/60 dark:bg-clay-400/10" : ""}`}>
            <div className="w-14 shrink-0 text-sm">
              <time dateTime={day} aria-current={day === today ? "date" : undefined} className={`font-semibold tabular-nums ${day === today ? "text-primary" : ""}`}>{Number(day.slice(-2))}</time>
              <p className="text-xs text-muted-foreground">{WEEKDAY_LABELS[isoWeekday(day) as keyof typeof WEEKDAY_LABELS]}</p>
            </div>
            <ul className="min-w-0 flex-1 space-y-1.5">
              {byDay.get(day)?.map((lesson) => (
                <li key={lesson.key}>
                  <CalendarLessonButton
                    studentId={lesson.studentId}
                    studentName={lesson.studentName}
                    date={lesson.date}
                    time={lesson.timeUnknown ? "Chưa ghi giờ" : `${lesson.startTime}–${lesson.endTime}`}
                    status={styles[lesson.status].label}
                    color={styles[lesson.status].color}
                    icon={lesson.status === "pending" ? <Clock3 className="size-3.5 shrink-0" aria-hidden="true" /> : undefined}
                    session={lesson.session}
                    reference={lesson.reference}
                  />
                </li>
              )) ?? <p className="text-sm text-muted-foreground">Không có buổi học.</p>}
            </ul>
          </li>
        ))}
      </ol>
      <div className="hidden overflow-x-auto border-y border-border sm:block" tabIndex={0} role="region" aria-label="Lịch theo ngày">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-7 bg-muted text-center text-xs font-semibold text-muted-foreground">
            {WEEKDAYS.map((day) => <div className="border-r border-border py-2.5 last:border-r-0" key={day}>{WEEKDAY_LABELS[day]}</div>)}
          </div>
          <div className="grid grid-cols-7 auto-rows-fr">
            {days.map((day) => {
              const inMonth = day >= from && day <= to;
              const isToday = day === today;
              return (
                <section key={day} aria-label={formatDateVi(day)} className={`group/day relative min-w-0 min-h-24 border-t border-border p-1.5 sm:p-2 [&:not(:nth-child(7n))]:border-r ${inMonth ? (isToday ? "bg-clay-50/60 dark:bg-clay-400/10" : "bg-card") : "bg-background text-stone-500 dark:text-stone-400"}`}>
                  <div className="mb-1.5 flex items-center justify-between gap-1">
                    <time dateTime={day} aria-current={isToday ? "date" : undefined}
                    className={`inline-grid size-7 place-items-center rounded-full text-sm font-medium tabular-nums ${isToday ? "bg-brand text-brand-foreground" : ""}`}>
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
                            icon={lesson.status === "pending" ? <Clock3 className="size-3.5 shrink-0" aria-hidden="true" /> : undefined}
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
        <p className="px-4 pt-3 text-sm text-muted-foreground sm:px-5">
          Tháng này chưa có lịch đã lưu. <Link href="/students" className="font-medium text-primary hover:underline">Xem lịch tuần của học viên</Link>
        </p>
      )}
      <ul aria-label="Trạng thái buổi học" className="flex flex-wrap gap-x-4 gap-y-2 px-4 py-3 text-xs text-muted-foreground sm:px-5">
        {(Object.keys(styles) as (keyof typeof styles)[]).filter((key) => lessons.some((lesson) => lesson.status === key)).map((key) => ({ ...styles[key] })).map(({ label, icon: Icon, color }) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={`grid size-6 place-items-center rounded border ${color}`}><Icon className="size-4" aria-hidden="true" /></span>{label}
          </li>
        ))}
      </ul>
    </section>
  );
}
