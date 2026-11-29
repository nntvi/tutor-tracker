import Link from "next/link";

import type { FeeSummary } from "@/lib/billing/schema";
import { formatVnd } from "@/lib/students/schema";

/** Bảng học phí theo học viên: số buổi "Đã dạy" và tổng VND, kèm dòng tổng chung. */
export function FeeSummaryTable({ summary, empty }: { summary: FeeSummary; empty: string }) {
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
          <th className="pb-2 text-right font-medium">Buổi đã dạy</th>
          <th className="pb-2 text-right font-medium">Thành tiền</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {summary.rows.map((r) => (
          <tr key={r.studentId} data-student-id={r.studentId}>
            <td className="py-2">
              <Link href={`/students/${r.studentId}`} className="hover:underline">
                {r.studentName}
              </Link>
            </td>
            <td className="py-2 text-right tabular-nums">{r.sessions}</td>
            <td className="py-2 text-right tabular-nums">{formatVnd(r.total)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="border-t font-semibold" data-fee-total>
          <td className="pt-2">Tổng cộng</td>
          <td className="pt-2 text-right tabular-nums">{summary.sessions}</td>
          <td className="pt-2 text-right tabular-nums">{formatVnd(summary.total)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
