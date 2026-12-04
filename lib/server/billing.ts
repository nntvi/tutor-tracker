import { getDb } from "./db";
import type { FeeRow, FeeSummary, TaughtFeeLesson } from "@/lib/billing/schema";

type LessonRow = {
  student_id: number;
  student_name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  time_unknown: number;
  fee: number;
};

/** Tổng tiền và danh sách buổi đã dạy, cùng đọc từ một ảnh chụp dữ liệu. */
export function getFeeSummary(from: string, to: string): FeeSummary & { lessonsByStudent: Map<number, TaughtFeeLesson[]> } {
  const lessons = getDb().prepare(
    `SELECT s.id AS student_id, s.name AS student_name, se.session_date,
            se.start_time, se.end_time, se.time_unknown, se.fee
       FROM sessions se
       JOIN students s ON s.id = se.student_id
      WHERE se.status = 'taught' AND se.session_date BETWEEN ? AND ?
      ORDER BY se.session_date, se.start_time, se.id`,
  ).all(from, to) as LessonRow[];

  const totals = new Map<number, FeeRow>();
  const lessonsByStudent = new Map<number, TaughtFeeLesson[]>();
  for (const lesson of lessons) {
    if (!totals.has(lesson.student_id)) {
      totals.set(lesson.student_id, {
        studentId: lesson.student_id, studentName: lesson.student_name, sessions: 0, total: 0,
      });
      lessonsByStudent.set(lesson.student_id, []);
    }
    const row = totals.get(lesson.student_id)!;
    row.sessions += 1;
    row.total += lesson.fee;
    lessonsByStudent.get(lesson.student_id)!.push({
      date: lesson.session_date,
      time: lesson.time_unknown ? null : `${lesson.start_time}–${lesson.end_time}`,
    });
  }

  const rows = [...totals.values()].sort((a, b) => a.studentName.localeCompare(b.studentName, "vi"));
  return {
    from, to, rows, lessonsByStudent,
    sessions: lessons.length,
    total: rows.reduce((sum, row) => sum + row.total, 0),
  };
}
