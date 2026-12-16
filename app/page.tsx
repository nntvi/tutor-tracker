import { connection } from "next/server";

import { TeachingCalendar, type CalendarLesson } from "@/components/teaching-calendar";
import { monthOf, monthRange, parseMonth } from "@/lib/billing/schema";
import { getSessionOverview, listSessionsBetween } from "@/lib/server/sessions";
import { listArchivedCalendarReferences, listStudents } from "@/lib/server/students";
import { addDays, isoWeekday } from "@/lib/sessions/schema";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  await connection();
  const overview = getSessionOverview();
  const today = overview.now.date;
  const month = parseMonth((await searchParams).month) ?? monthOf(today);
  const { from, to } = monthRange(month);
  const archivedReferences = listArchivedCalendarReferences();
  const students = listStudents().map((student) => ({
    ...student,
    slots: [
      ...student.schedules.map((slot) => ({ ...slot, referenceOnly: false })),
      ...(archivedReferences.get(student.id) ?? []).map((slot) => ({ ...slot, referenceOnly: true })),
    ],
  }));

  const savedSessions = listSessionsBetween(from, to, overview.now);
  const savedSlots = new Set(savedSessions.map((lesson) => `${lesson.scheduleId}:${lesson.date}`));
  const savedTimes = new Set(savedSessions.map((lesson) => `${lesson.studentId}:${lesson.date}:${lesson.startTime}:${lesson.endTime}`));
  const lessons: CalendarLesson[] = savedSessions.map((lesson) => ({
    ...lesson,
    session: lesson,
    key: `schedule-${lesson.scheduleId}`,
    status: lesson.status === "scheduled" && lesson.ended ? "pending" : lesson.status,
  }));

  for (let day = from; day <= to; day = addDays(day, 1)) {
    const weekday = isoWeekday(day);
    for (const student of students) {
      if (day < student.startDate || (student.stopDate && day >= student.stopDate)) continue;
      for (const schedule of student.slots) {
        if (schedule.weekday !== weekday || savedSlots.has(`${schedule.id}:${day}`)) continue;
        const beforeStart = schedule.effectiveFrom && `${day} ${schedule.endTime}` <= schedule.effectiveFrom;
        const reference = beforeStart && schedule.calendarFrom && day >= schedule.calendarFrom;
        if (reference) {
          if (savedTimes.has(`${student.id}:${day}:${schedule.startTime}:${schedule.endTime}`)) continue;
        } else if (schedule.referenceOnly || beforeStart || day <= today) continue;
        lessons.push({
          ...schedule,
          key: `schedule-${schedule.id}`,
          date: day,
          studentId: student.id,
          studentName: student.name,
          status: reference ? "reference" : "scheduled",
          reference: reference ? {
            scheduleId: schedule.id,
            date: day,
            ended: `${day} ${schedule.endTime}` <= overview.now.stamp,
            endTime: schedule.endTime,
          } : undefined,
        });
      }
    }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background">
      <div className="mx-auto flex max-w-[112rem] flex-col gap-6 px-4 py-5 sm:px-8 lg:px-10 lg:py-6">
        <TeachingCalendar month={month} today={today} lessons={lessons} />
      </div>
    </main>
  );
}
