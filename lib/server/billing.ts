// Tính học phí: chỉ ĐỌC, không sinh/sửa buổi.
// Chỉ đếm buổi status = 'taught', lọc theo session_date (ngày học, giờ Việt Nam) và cộng
// học phí đã chụp tại từng buổi (sessions.fee) — không dùng học phí hiện tại của học viên
// và không dùng confirmed_at. Mỗi buổi là một dòng duy nhất nên xác nhận lặp không thể
// làm tổng bị cộng hai lần.

import { getDb } from "./db";
import { monthOf, monthRange, type FeeRow, type FeeSummary } from "@/lib/billing/schema";
import { localNow } from "@/lib/sessions/schema";

/** Tổng học phí theo học viên trong khoảng ngày [from, to] (gồm cả hai đầu). */
export function getFeeSummary(from: string, to: string): FeeSummary {
  const rows = getDb()
    .prepare(
      `SELECT s.id AS student_id, s.name AS student_name,
              COUNT(*) AS sessions, SUM(se.fee) AS total
         FROM sessions se
         JOIN students s ON s.id = se.student_id
        WHERE se.status = 'taught' AND se.session_date BETWEEN ? AND ?
        GROUP BY s.id`,
    )
    .all(from, to) as { student_id: number; student_name: string; sessions: number; total: number }[];

  const list: FeeRow[] = rows
    .map((r) => ({
      studentId: r.student_id,
      studentName: r.student_name,
      sessions: Number(r.sessions),
      total: Number(r.total),
    }))
    .sort((a, b) => a.studentName.localeCompare(b.studentName, "vi"));

  return {
    from,
    to,
    rows: list,
    sessions: list.reduce((n, r) => n + r.sessions, 0),
    total: list.reduce((n, r) => n + r.total, 0),
  };
}

/** Từ ngày 1 của tháng hiện tại đến hết hôm nay (Asia/Ho_Chi_Minh). */
export function getMonthToDateSummary(): FeeSummary & { month: string; today: string } {
  const today = localNow().date;
  const month = monthOf(today);
  return { ...getFeeSummary(monthRange(month).from, today), month, today };
}

/** Cả tháng "YYYY-MM" (ngày 1 đến ngày cuối tháng). */
export function getMonthSummary(month: string): FeeSummary {
  const { from, to } = monthRange(month);
  return getFeeSummary(from, to);
}
