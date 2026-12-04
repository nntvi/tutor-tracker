// Kiểu dữ liệu và xử lý tháng cho phần học phí. Tệp thuần (không đụng DB).

import { addDays } from "@/lib/sessions/schema";

export type FeeRow = {
  studentId: number;
  studentName: string;
  /** Số buổi "Đã dạy" trong khoảng. */
  sessions: number;
  /** Tổng VND, cộng theo học phí chụp tại từng buổi. */
  total: number;
};

export type TaughtFeeLesson = { date: string; time: string | null };

export type FeeSummary = {
  /** Khoảng ngày (gồm cả hai đầu), "YYYY-MM-DD" theo giờ Việt Nam. */
  from: string;
  to: string;
  rows: FeeRow[];
  sessions: number;
  total: number;
};

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "YYYY-MM" hợp lệ (năm 2000–2100) hay không. */
export function parseMonth(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const m = MONTH_RE.exec(raw.trim());
  if (!m) return null;
  const y = Number(m[1]);
  return y >= 2000 && y <= 2100 ? `${m[1]}-${m[2]}` : null;
}

export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** Ngày đầu và ngày cuối của tháng "YYYY-MM". */
export function monthRange(month: string): { from: string; to: string } {
  const from = `${month}-01`;
  const to = addDays(`${shiftMonth(month, 1)}-01`, -1);
  return { from, to };
}

export function shiftMonth(month: string, delta: number): string {
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7)) - 1 + delta;
  const ny = y + Math.floor(m / 12);
  const nm = ((m % 12) + 12) % 12;
  return `${String(ny).padStart(4, "0")}-${String(nm + 1).padStart(2, "0")}`;
}

/** "2026-11" → "11/2026". */
export function formatMonthVi(month: string): string {
  return `${Number(month.slice(5, 7))}/${month.slice(0, 4)}`;
}
