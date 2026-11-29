// Truy cập dữ liệu học viên. Mọi thao tác ghi chạy trong một transaction.

import { getDb, transaction } from "./db";
import { generateSessionsIn, syncUpcomingIn } from "./sessions";
import { localNow } from "@/lib/sessions/schema";
import {
  StudentValidationError,
  sortSchedules,
  type FieldErrors,
  type Schedule,
  type Student,
  type StudentInput,
  type Weekday,
} from "@/lib/students/schema";

type StudentRow = {
  id: number;
  name: string;
  fee_per_session: number;
  start_date: string;
  created_at: string;
  updated_at: string;
};

type ScheduleRow = {
  id: number;
  student_id: number;
  weekday: number;
  start_time: string;
  end_time: string;
};

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

function toSchedule(r: ScheduleRow): Schedule {
  return {
    id: r.id,
    weekday: r.weekday as Weekday,
    startTime: r.start_time,
    endTime: r.end_time,
  };
}

function toStudent(r: StudentRow, schedules: ScheduleRow[]): Student {
  return {
    id: r.id,
    name: r.name,
    feePerSession: r.fee_per_session,
    startDate: r.start_date,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    schedules: sortSchedules(schedules.map(toSchedule)),
  };
}

export function listStudents(): Student[] {
  const db = getDb();
  const students = db
    .prepare("SELECT * FROM students")
    .all() as unknown as StudentRow[];
  const schedules = db
    .prepare(
      "SELECT id, student_id, weekday, start_time, end_time FROM student_schedules WHERE archived_at IS NULL",
    )
    .all() as unknown as ScheduleRow[];

  const byStudent = new Map<number, ScheduleRow[]>();
  for (const s of schedules) {
    const list = byStudent.get(s.student_id) ?? [];
    list.push(s);
    byStudent.set(s.student_id, list);
  }
  return students
    .map((s) => toStudent(s, byStudent.get(s.id) ?? []))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

export function getStudent(id: number): Student | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM students WHERE id = ?").get(id) as
    | StudentRow
    | undefined;
  if (!row) return null;
  const schedules = db
    .prepare(
      "SELECT id, student_id, weekday, start_time, end_time FROM student_schedules WHERE student_id = ? AND archived_at IS NULL",
    )
    .all(id) as unknown as ScheduleRow[];
  return toStudent(row, schedules);
}

export function createStudent(input: StudentInput): Student {
  const db = getDb();
  const errors: FieldErrors = {};
  input.schedules.forEach((s, i) => {
    if (s.id !== undefined) errors[`schedules.${i}.id`] = "Học viên mới không thể có mã lịch cũ.";
  });
  if (Object.keys(errors).length) throw new StudentValidationError(errors);

  const id = transaction(db, () => {
    const res = db
      .prepare("INSERT INTO students (name, fee_per_session, start_date) VALUES (?, ?, ?)")
      .run(input.name, input.feePerSession, input.startDate);
    const studentId = Number(res.lastInsertRowid);
    const insert = db.prepare(
      "INSERT INTO student_schedules (student_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)",
    );
    for (const s of input.schedules) {
      insert.run(studentId, s.weekday, s.startTime, s.endTime);
    }
    return studentId;
  });
  return getStudent(id)!;
}

/**
 * Cập nhật học viên và đồng bộ lịch:
 * - lịch có `id` → UPDATE tại chỗ (giữ nguyên ID),
 * - lịch không có `id` → INSERT,
 * - lịch đang hoạt động không còn trong danh sách → đánh dấu archived_at.
 * Trả về null nếu không tìm thấy học viên.
 */
export function updateStudent(id: number, input: StudentInput): Student | null {
  const db = getDb();
  const found = transaction(db, () => {
    const exists = db.prepare("SELECT 1 FROM students WHERE id = ?").get(id);
    if (!exists) return false;

    // Chốt lịch sử trước khi sửa: sinh bù các buổi ĐÃ KẾT THÚC theo lịch/học phí CŨ
    // (phòng khi app tắt nhiều ngày), để lịch mới không bị suy diễn ngược về quá khứ.
    // Buổi chưa kết thúc mà chưa có thì để lần sinh sau khi sửa tạo bằng lịch/học phí MỚI.
    const now = localNow();
    generateSessionsIn(db, now, id, { endedOnly: true });

    const activeIds = new Set(
      (
        db
          .prepare("SELECT id FROM student_schedules WHERE student_id = ? AND archived_at IS NULL")
          .all(id) as { id: number }[]
      ).map((r) => r.id),
    );

    const errors: FieldErrors = {};
    input.schedules.forEach((s, i) => {
      if (s.id !== undefined && !activeIds.has(s.id)) {
        errors[`schedules.${i}.id`] = "Lịch không thuộc học viên này hoặc đã bị xoá.";
      }
    });
    if (Object.keys(errors).length) throw new StudentValidationError(errors);

    db.prepare(
      `UPDATE students SET name = ?, fee_per_session = ?, start_date = ?, updated_at = ${NOW} WHERE id = ?`,
    ).run(input.name, input.feePerSession, input.startDate, id);

    // Lịch thêm/sửa chỉ có hiệu lực từ bây giờ (effective_from); lịch không đổi giữ nguyên.
    const keep = new Set<number>();
    const changed: number[] = [];
    const update = db.prepare(
      `UPDATE student_schedules
         SET weekday = ?, start_time = ?, end_time = ?, effective_from = ?, updated_at = ${NOW}
       WHERE id = ? AND student_id = ?
         AND (weekday IS NOT ? OR start_time IS NOT ? OR end_time IS NOT ?)`,
    );
    const insert = db.prepare(
      "INSERT INTO student_schedules (student_id, weekday, start_time, end_time, effective_from) VALUES (?, ?, ?, ?, ?)",
    );
    for (const s of input.schedules) {
      if (s.id !== undefined) {
        keep.add(s.id);
        const res = update.run(
          s.weekday, s.startTime, s.endTime, now.stamp,
          s.id, id, s.weekday, s.startTime, s.endTime,
        );
        if (Number(res.changes) > 0) changed.push(s.id);
      } else {
        insert.run(id, s.weekday, s.startTime, s.endTime, now.stamp);
      }
    }

    const archive = db.prepare(
      `UPDATE student_schedules SET archived_at = ${NOW}, updated_at = ${NOW} WHERE id = ?`,
    );
    for (const sid of activeIds) {
      if (!keep.has(sid)) {
        archive.run(sid);
        changed.push(sid);
      }
    }

    // Buổi đã tạo giữ nguyên đơn giá; chỉ buổi chưa tới của lịch bị đổi/bỏ (hoặc nằm trước
    // ngày bắt đầu mới) bị xoá. Buổi sinh ra sau đây dùng học phí mới.
    syncUpcomingIn(db, now, id, {
      changedScheduleIds: changed,
      startDate: input.startDate,
    });
    generateSessionsIn(db, now, id);
    return true;
  });
  return found ? getStudent(id) : null;
}
