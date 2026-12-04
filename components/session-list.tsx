import Link from "next/link";

import { SessionActions } from "@/components/session-actions";
import { cn } from "@/lib/utils";
import { isoWeekday, STATUS_LABELS, type Session } from "@/lib/sessions/schema";
import { WEEKDAY_LABELS, formatDateVi, formatVnd, type Weekday } from "@/lib/students/schema";

export function StatusBadge({ s }: { s: Session }) {
  let label: string = STATUS_LABELS[s.status];
  let tone = "bg-secondary text-secondary-foreground";
  if (s.status === "scheduled") {
    if (s.ended) {
      label = "Chờ xác nhận";
      tone = "bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200";
    } else {
      label = "Sắp/đang học";
    }
  } else if (s.status === "taught") {
    tone = "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200";
  } else {
    tone = "bg-rose-100 dark:bg-rose-950/80 text-rose-900 dark:text-rose-200";
  }
  return <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", tone)}>{label}</span>;
}

export function SessionList({
  sessions,
  showDate = false,
  showStudent = true,
  empty,
}: {
  sessions: Session[];
  showDate?: boolean;
  showStudent?: boolean;
  empty: string;
}) {
  if (sessions.length === 0) {
    return <p className="text-muted-foreground text-sm">{empty}</p>;
  }
  return (
    <ul className="flex flex-col divide-y">
      {sessions.map((s) => (
        <li
          key={s.id}
          className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0"
          data-session-id={s.id}
        >
          <div className="flex min-w-0 flex-col gap-1 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              {showDate && (
                <span className="font-medium">
                  {WEEKDAY_LABELS[isoWeekday(s.date) as Weekday]}, {formatDateVi(s.date)}
                </span>
              )}
              <span className="tabular-nums">
                {s.timeUnknown ? "Chưa ghi giờ" : `${s.startTime}–${s.endTime}`}
              </span>
              {showStudent && (
                <Link href={`/students/${s.studentId}`} className="font-medium hover:underline">
                  {s.studentName}
                </Link>
              )}
              <StatusBadge s={s} />
            </div>
            <p className="text-muted-foreground text-xs">
              {formatVnd(s.fee)} / buổi
              {s.status === "absent" && s.absenceReason ? ` · Lý do: ${s.absenceReason}` : ""}
            </p>
          </div>
          <SessionActions
            sessionId={s.id}
            status={s.status}
            ended={s.ended}
            endTime={s.endTime}
          />
        </li>
      ))}
    </ul>
  );
}
