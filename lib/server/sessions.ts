// Buổi học: sinh từ lịch tuần, đồng bộ khi đổi lịch, xác nhận Đã dạy/Nghỉ.
// Mọi thao tác ghi chạy trong transaction BEGIN IMMEDIATE; ngày/giờ theo Asia/Ho_Chi_Minh.

import type { DatabaseSync } from "node:sqlite";

import { getPage } from "@/lib/pagination";
import { getDb, transaction } from "./db";
import {
  addDays,
  isoWeekday,
  localNow,
  localToEpochMs,
  type ConfirmInput,
  type LocalNow,
  type Session,
  type SessionStatus,
} from "@/lib/sessions/schema";

type SessionRow = {
  id: number;
  student_id: number;
  student_name: string;
  schedule_id: number;
  session_date: string;
  start_time: string;
  end_time: string;
  fee: number;
  time_unknown: number;
  status: SessionStatus;
  absence_reason: string | null;
  confirmed_at: string | null;
};

const NOW_UTC = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
/** Biểu thức SQL: buổi đã qua giờ kết thúc so với tham số :stamp. */
const ENDED_SQL = "(se.session_date || ' ' || se.end_time) <= ?";

const VISIBLE_SESSION = "(se.status <> 'scheduled' OR s.stop_date IS NULL OR se.session_date < s.stop_date)";

const SELECT_SESSION = `
  SELECT se.id, se.student_id, s.name AS student_name, se.schedule_id, se.session_date,
         se.start_time, se.end_time, se.time_unknown, se.fee, se.status, se.absence_reason, se.confirmed_at
    FROM sessions se
    JOIN students s ON s.id = se.student_id`;

function toSession(r: SessionRow, now: LocalNow): Session {
  return {
    id: r.id,
    studentId: r.student_id,
    studentName: r.student_name,
    scheduleId: r.schedule_id,
    date: r.session_date,
    startTime: r.start_time,
    endTime: r.end_time,
    fee: r.fee,
    timeUnknown: r.time_unknown === 1,
    status: r.status,
    absenceReason: r.absence_reason,
    confirmedAt: r.confirmed_at,
    endsAt: localToEpochMs(r.session_date, r.end_time),
    ended: `${r.session_date} ${r.end_time}` <= now.stamp,
  };
}

type ActiveScheduleRow = {
  id: number;
  student_id: number;
  weekday: number;
  start_time: string;
  end_time: string;
  effective_from: string | null;
  start_date: string;
  stop_date: string | null;
  fee_per_session: number;
};

/**
 * Sinh các buổi còn thiếu từ lịch đang hoạt động, từ ngày bắt đầu (hoặc thời điểm lịch
 * có hiệu lực) đến hết hôm nay. Phải gọi bên trong transaction. Chạy lại bao nhiêu lần
 * cũng không trùng nhờ khoá duy nhất (schedule_id, session_date) + ON CONFLICT DO NOTHING;
 * buổi đã có không bao giờ bị ghi đè. Trả về số buổi mới.
 *
 * Buổi mới chụp học phí hiện tại của học viên. `endedOnly` chỉ sinh buổi đã kết thúc
 * (so với `now`) — dùng khi chốt lịch sử ngay trước lúc sửa học viên, để buổi chưa tới
 * không bị tạo bằng học phí/lịch cũ.
 */
export function generateSessionsIn(
  db: DatabaseSync,
  now: LocalNow,
  studentId?: number,
  opts: { endedOnly?: boolean } = {},
): number {
  const schedules = db
    .prepare(
      `SELECT sc.id, sc.student_id, sc.weekday, sc.start_time, sc.end_time, sc.effective_from,
              s.start_date, s.stop_date, s.fee_per_session
         FROM student_schedules sc
         JOIN students s ON s.id = sc.student_id
        WHERE sc.archived_at IS NULL ${studentId === undefined ? "" : "AND sc.student_id = ?"}`,
    )
    .all(...(studentId === undefined ? [] : [studentId])) as unknown as ActiveScheduleRow[];
  if (schedules.length === 0) return 0;

  const existing = new Set(
    (
      db
        .prepare(
          `SELECT schedule_id || '|' || session_date AS k FROM sessions
            WHERE schedule_id IN (SELECT id FROM student_schedules WHERE archived_at IS NULL
                                  ${studentId === undefined ? "" : "AND student_id = ?"})`,
        )
        .all(...(studentId === undefined ? [] : [studentId])) as { k: string }[]
    ).map((r) => r.k),
  );

  const insert = db.prepare(
    `INSERT INTO sessions (student_id, schedule_id, session_date, start_time, end_time, fee)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (schedule_id, session_date) DO NOTHING`,
  );

  let created = 0;
  for (const sc of schedules) {
    let from = sc.start_date;
    if (sc.effective_from && sc.effective_from.slice(0, 10) > from) {
      from = sc.effective_from.slice(0, 10);
    }
    if (from > now.date) continue;
    const first = addDays(from, (sc.weekday - isoWeekday(from) + 7) % 7);
    for (let d = first; d <= now.date && (!sc.stop_date || d < sc.stop_date); d = addDays(d, 7)) {
      if (existing.has(`${sc.id}|${d}`)) continue;
      if (opts.endedOnly && `${d} ${sc.end_time}` > now.stamp) continue;
      // Lịch thêm/sửa giữa chừng: bỏ buổi đã kết thúc trước khi lịch có hiệu lực.
      if (sc.effective_from && `${d} ${sc.end_time}` <= sc.effective_from) continue;
      const res = insert.run(sc.student_id, sc.id, d, sc.start_time, sc.end_time, sc.fee_per_session);
      created += Number(res.changes);
    }
  }
  return created;
}

/**
 * Đồng bộ buổi CHƯA KẾT THÚC (và vì thế chưa xác nhận) của học viên sau khi đổi lịch
 * hoặc ngày bắt đầu: xoá buổi chưa tới không còn hợp lệ để lần sinh kế tiếp tạo lại.
 * Không sửa học phí: mọi buổi đã tạo và còn tồn tại (kể cả chưa kết thúc) giữ đơn giá
 * đã chụp; học phí mới chỉ áp cho buổi được sinh sau đó. Phải gọi trong transaction.
 */
export function syncUpcomingIn(
  db: DatabaseSync,
  now: LocalNow,
  studentId: number,
  opts: { changedScheduleIds: number[]; startDate: string },
) {
  const upcoming = `status = 'scheduled' AND (session_date || ' ' || end_time) > ?`;
  if (opts.changedScheduleIds.length > 0) {
    // Lịch bị đổi giờ/thứ hoặc bị bỏ: xoá buổi chưa tới theo lịch cũ; lần sinh kế tiếp
    // sẽ tạo lại theo lịch mới nếu còn hợp lệ.
    const del = db.prepare(`DELETE FROM sessions WHERE schedule_id = ? AND ${upcoming}`);
    for (const sid of opts.changedScheduleIds) del.run(sid, now.stamp);
  }
  // Ngày bắt đầu bị lùi về sau: bỏ buổi chưa tới nằm trước ngày bắt đầu mới.
  db.prepare(`DELETE FROM sessions WHERE student_id = ? AND session_date < ? AND ${upcoming}`).run(
    studentId,
    opts.startDate,
    now.stamp,
  );
}

/** Sinh bù toàn bộ rồi trả về buổi hôm nay và buổi chờ xác nhận (kể cả ngày trước). */
export function getSessionOverview(): { now: LocalNow; today: Session[]; pending: Session[] } {
  const db = getDb();
  const now = localNow();
  transaction(db, () => generateSessionsIn(db, now));

  const today = db
    .prepare(`${SELECT_SESSION} WHERE se.session_date = ? AND ${VISIBLE_SESSION} ORDER BY se.start_time, s.name`)
    .all(now.date) as unknown as SessionRow[];
  const pending = db
    .prepare(
      `${SELECT_SESSION} WHERE se.status = 'scheduled' AND ${VISIBLE_SESSION} AND ${ENDED_SQL}
        ORDER BY se.session_date, se.start_time, s.name`,
    )
    .all(now.stamp) as unknown as SessionRow[];

  return {
    now,
    today: today.map((r) => toSession(r, now)),
    pending: pending.map((r) => toSession(r, now)),
  };
}

export function listSessionsBetween(from: string, to: string, now: LocalNow): Session[] {
  const rows = getDb()
    .prepare(`${SELECT_SESSION} WHERE se.session_date BETWEEN ? AND ? AND ${VISIBLE_SESSION}`)
    .all(from, to) as unknown as SessionRow[];
  return rows.map((row) => toSession(row, now));
}

/** Buổi của một học viên, mới nhất trước. */
export function listStudentSessions(studentId: number, requestedPage?: string, pageSize = 10) {
  const db = getDb();
  const now = localNow();
  transaction(db, () => generateSessionsIn(db, now, studentId));
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM sessions se JOIN students s ON s.id = se.student_id WHERE se.student_id = ? AND ${VISIBLE_SESSION}`).get(studentId) as { total: number };
  const page = getPage(requestedPage, total, pageSize);
  const rows = db
    .prepare(
      `${SELECT_SESSION} WHERE se.student_id = ? AND ${VISIBLE_SESSION}
        ORDER BY se.session_date DESC, se.start_time DESC, se.id DESC LIMIT ? OFFSET ?`,
    )
    .all(studentId, pageSize, page.offset) as unknown as SessionRow[];
  return { sessions: rows.map((r) => toSession(r, now)), page, total };
}

export type ConfirmResult =
  | { kind: "ok"; changed: boolean; session: Session }
  | { kind: "not_found" }
  | { kind: "not_ended"; endTime: string };

function sessionById(db: DatabaseSync, id: number): SessionRow | undefined {
  return db.prepare(`${SELECT_SESSION} WHERE se.id = ? AND ${VISIBLE_SESSION}`).get(id) as SessionRow | undefined;
}

function confirmStoredSession(db: DatabaseSync, row: SessionRow, now: LocalNow, input: ConfirmInput): ConfirmResult {
  if (`${row.session_date} ${row.end_time}` > now.stamp) return { kind: "not_ended", endTime: row.end_time };
  if (row.status === input.status && row.absence_reason === input.reason) {
    return { kind: "ok", changed: false, session: toSession(row, now) };
  }
  db.prepare(
    `UPDATE sessions
        SET status = ?, absence_reason = ?, confirmed_at = ${NOW_UTC}, updated_at = ${NOW_UTC}
      WHERE id = ?`,
  ).run(input.status, input.reason, row.id);
  return { kind: "ok", changed: true, session: toSession(sessionById(db, row.id)!, now) };
}

/** Xác nhận sau giờ kết thúc. Gửi lại cùng trạng thái và lý do không ghi thêm. */
export function confirmSession(id: number, input: ConfirmInput): ConfirmResult {
  const db = getDb();
  return transaction(db, () => {
    const row = sessionById(db, id);
    return row ? confirmStoredSession(db, row, localNow(), input) : { kind: "not_found" };
  });
}

type ReferenceSlot = {
  student_id: number;
  weekday: number;
  start_time: string;
  end_time: string;
  calendar_from: string;
  effective_from: string;
  start_date: string;
  stop_date: string | null;
  fee: number;
};

/** Ô tham chiếu chỉ thành bản ghi buổi học khi người dùng xác nhận. */
export function confirmReferenceSession(scheduleId: number, date: string, input: ConfirmInput): ConfirmResult {
  const db = getDb();
  return transaction(db, () => {
    const slot = db.prepare(
      `SELECT sc.student_id, sc.weekday, sc.start_time, sc.end_time, sc.calendar_from, sc.effective_from,
              s.start_date, s.stop_date,
              COALESCE((SELECT fee FROM sessions
                         WHERE student_id = s.id AND session_date <= ? AND status IN ('taught', 'absent')
                         ORDER BY session_date DESC, start_time DESC, id DESC LIMIT 1), s.fee_per_session) AS fee
         FROM student_schedules sc JOIN students s ON s.id = sc.student_id
        WHERE sc.id = ? AND sc.calendar_from IS NOT NULL AND sc.effective_from IS NOT NULL`,
    ).get(date, scheduleId) as ReferenceSlot | undefined;
    if (!slot || date < slot.start_date || date < slot.calendar_from ||
        (slot.stop_date && date >= slot.stop_date) || isoWeekday(date) !== slot.weekday ||
        `${date} ${slot.end_time}` > slot.effective_from) return { kind: "not_found" };

    const now = localNow();
    if (`${date} ${slot.end_time}` > now.stamp) return { kind: "not_ended", endTime: slot.end_time };
    const existing = db.prepare(
      `${SELECT_SESSION} WHERE se.student_id = ? AND se.session_date = ?
        AND (se.schedule_id = ? OR (se.start_time = ? AND se.end_time = ?))
        ORDER BY (se.schedule_id = ?) DESC, se.id LIMIT 1`,
    ).get(slot.student_id, date, scheduleId, slot.start_time, slot.end_time, scheduleId) as SessionRow | undefined;
    if (existing) return confirmStoredSession(db, existing, now, input);

    const { lastInsertRowid } = db.prepare(
      `INSERT INTO sessions
        (student_id, schedule_id, session_date, start_time, end_time, fee, status, absence_reason, confirmed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ${NOW_UTC})`,
    ).run(slot.student_id, scheduleId, date, slot.start_time, slot.end_time, slot.fee, input.status, input.reason);
    return { kind: "ok", changed: true, session: toSession(sessionById(db, Number(lastInsertRowid))!, now) };
  });
}
