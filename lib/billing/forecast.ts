import { addDays, isoWeekday } from "@/lib/sessions/schema";
import type { Weekday } from "@/lib/students/schema";

export function countWeeklySessions(
  from: string,
  to: string,
  startDate: string,
  weekday: Weekday,
): number {
  const start = from > startDate ? from : startDate;
  if (start > to) return 0;

  const first = addDays(start, (weekday - isoWeekday(start) + 7) % 7);
  if (first > to) return 0;

  const dayDifference = Date.parse(to) - Date.parse(first);
  return 1 + Math.floor(dayDifference / (7 * 86_400_000));
}
