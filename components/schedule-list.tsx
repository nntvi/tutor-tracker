import { WEEKDAY_LABELS, type Schedule } from "@/lib/students/schema";

export function ScheduleList({ schedules }: { schedules: Schedule[] }) {
  if (schedules.length === 0) {
    return <span className="text-muted-foreground">Chưa có lịch</span>;
  }
  return (
    <ul className="flex flex-wrap gap-1.5">
      {schedules.map((s) => (
        <li key={s.id} className="bg-secondary rounded-md px-2 py-0.5 text-xs">
          {WEEKDAY_LABELS[s.weekday]} {s.startTime}–{s.endTime}
        </li>
      ))}
    </ul>
  );
}
