import Link from "next/link";

import { ParentMessage } from "@/components/parent-message";
import type { FeeRow, FeeSummary, TaughtFeeLesson } from "@/lib/billing/schema";
import { formatDateVi, formatVnd } from "@/lib/students/schema";

/** Bảng học phí theo học viên: số buổi "Đã dạy" và tổng VND, kèm dòng tổng chung. */
export function FeeSummaryTable({ summary, empty, sessionLabel = "Buổi đã dạy", showTotal = true, parentLessons }: {
  summary: FeeSummary;
  empty: string;
  sessionLabel?: string;
  showTotal?: boolean;
  parentLessons?: ReadonlyMap<number, readonly TaughtFeeLesson[]>;
}) {
  if (summary.rows.length === 0) {
    return (
      <p className="text-muted-foreground text-sm" data-fee-empty>
        {empty}
      </p>
    );
  }
  return (
    <table className="w-full text-sm" data-fee-table>
      <thead>
        <tr className="text-muted-foreground border-b text-left text-xs">
          <th className="pb-2 font-medium">Học viên</th>
          <th className="pb-2 text-right font-medium">{sessionLabel}</th>
          <th className="pb-2 text-right font-medium">Thành tiền</th>
          {parentLessons && <th className="pb-2 pl-3 text-right font-medium">Phụ huynh</th>}
        </tr>
      </thead>
      <tbody className="divide-y">
        {summary.rows.map((r) => (
          <tr key={r.studentId} data-student-id={r.studentId}>
            <td className="py-2">
              {r.studentId > 0 ? (
                <Link href={`/students/${r.studentId}`} className="hover:underline">{r.studentName}</Link>
              ) : r.studentName}
            </td>
            <td className="py-2 text-right tabular-nums">{r.sessions}</td>
            <td className="py-2 text-right tabular-nums">{formatVnd(r.total)}</td>
            {parentLessons && <td className="py-2 pl-3 text-right">
              <ParentMessage name={r.studentName} message={formatParentMessage(summary, r, parentLessons.get(r.studentId) ?? [])} />
            </td>}
          </tr>
        ))}
      </tbody>
      {showTotal && <tfoot>
        <tr className="border-t font-semibold" data-fee-total>
          <td className="pt-2">Tổng cộng</td>
          <td className="pt-2 text-right tabular-nums">{summary.sessions}</td>
          <td className="pt-2 text-right tabular-nums">{formatVnd(summary.total)}</td>
          {parentLessons && <td />}
        </tr>
      </tfoot>}
    </table>
  );
}

function formatParentMessage(summary: FeeSummary, row: FeeRow, lessons: readonly TaughtFeeLesson[]): string {
  const details = lessons.map((lesson) =>
    `- ${formatDateVi(lesson.date)}${lesson.time ? ` · ${lesson.time}` : ""}`,
  );
  return [
    `Chào anh/chị, em gửi tổng kết học phí của ${row.studentName} từ ngày ${formatDateVi(summary.from)} đến ngày ${formatDateVi(summary.to)}:`,
    "",
    "Các buổi đã dạy:",
    ...details,
    "",
    `Số buổi đã dạy: ${row.sessions} buổi`,
    `Tổng học phí: ${formatVnd(row.total)}`,
    "",
    "Em cảm ơn anh/chị!",
  ].join("\n");
}
