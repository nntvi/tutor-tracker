// Định dạng tệp sao lưu JSON và kiểm tra thuần (không đụng DB).
// Tệp lưu nguyên từng hàng của mọi bảng (tên cột SQLite), kể cả ID, lịch đã lưu trữ,
// thời điểm hiệu lực, đơn giá từng buổi, trạng thái/lý do và các mốc thời gian.

export const BACKUP_FORMAT = "tutor-tracker-backup";
/** Phiên bản định dạng tệp; tăng khi đổi cấu trúc JSON. */
export const BACKUP_FORMAT_VERSION = 1;
/** Giới hạn dung lượng tệp khôi phục. */
export const BACKUP_MAX_BYTES = 25 * 1024 * 1024;
export const BACKUP_MAX_MB = BACKUP_MAX_BYTES / 1024 / 1024;

export type StudentRow = {
  id: number;
  name: string;
  fee_per_session: number;
  start_date: string;
  stop_date: string | null;
  created_at: string;
  updated_at: string;
};

export type ScheduleRow = {
  id: number;
  student_id: number;
  weekday: number;
  start_time: string;
  end_time: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  effective_from: string | null;
  calendar_from: string | null;
};

export type SessionRow = {
  id: number;
  student_id: number;
  schedule_id: number;
  session_date: string;
  time_unknown: 0 | 1;
  start_time: string;
  end_time: string;
  fee: number;
  status: "scheduled" | "taught" | "absent";
  absence_reason: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type BackupTables = {
  students: StudentRow[];
  student_schedules: ScheduleRow[];
  sessions: SessionRow[];
};

export type BackupFile = {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  tables: BackupTables;
};

export type BackupSummary = {
  exportedAt: string;
  students: number;
  schedules: number;
  archivedSchedules: number;
  sessions: number;
  taughtSessions: number;
  absentSessions: number;
};

/** Thứ tự cột: dùng cho cả export, kiểm tra khoá và INSERT khi khôi phục. */
export const TABLE_COLUMNS = {
  students: ["id", "name", "fee_per_session", "start_date", "stop_date", "created_at", "updated_at"],
  student_schedules: [
    "id",
    "student_id",
    "weekday",
    "start_time",
    "end_time",
    "created_at",
    "updated_at",
    "archived_at",
    "effective_from",
    "calendar_from",
  ],
  sessions: [
    "id",
    "student_id",
    "schedule_id",
    "session_date",
    "time_unknown",
    "start_time",
    "end_time",
    "fee",
    "status",
    "absence_reason",
    "confirmed_at",
    "created_at",
    "updated_at",
  ],
} as const satisfies Record<keyof BackupTables, readonly string[]>;

export const TABLE_LABELS: Record<keyof BackupTables, string> = {
  students: "học viên",
  student_schedules: "lịch",
  sessions: "buổi học",
};

export function summarize(tables: BackupTables, exportedAt: string): BackupSummary {
  return {
    exportedAt,
    students: tables.students.length,
    schedules: tables.student_schedules.length,
    archivedSchedules: tables.student_schedules.filter((s) => s.archived_at !== null).length,
    sessions: tables.sessions.length,
    taughtSessions: tables.sessions.filter((s) => s.status === "taught").length,
    absentSessions: tables.sessions.filter((s) => s.status === "absent").length,
  };
}

export class BackupValidationError extends Error {
  constructor(public readonly problems: string[]) {
    super(problems[0] ?? "Tệp sao lưu không hợp lệ.");
    this.name = "BackupValidationError";
  }
}

// ---- Kiểm tra ----

const MAX_PROBLEMS = 20;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const LOCAL_STAMP_RE = /^(\d{4}-\d{2}-\d{2}) ([01]\d|2[0-3]):[0-5]\d$/;
const UTC_STAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

function isRealDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isUtcStamp(v: unknown): v is string {
  return typeof v === "string" && UTC_STAMP_RE.test(v) && !Number.isNaN(Date.parse(v));
}

function isId(v: unknown): v is number {
  return typeof v === "number" && Number.isSafeInteger(v) && v >= 1;
}

function isMoney(v: unknown): v is number {
  return typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

class Collector {
  problems: string[] = [];
  add(msg: string) {
    if (this.problems.length < MAX_PROBLEMS) this.problems.push(msg);
    else if (this.problems.length === MAX_PROBLEMS) this.problems.push("… và các lỗi khác.");
  }
  get full() {
    return this.problems.length > MAX_PROBLEMS;
  }
}

/** Kiểm tra đúng tập cột, không thiếu không thừa. Trả về false nếu hàng không dùng được. */
function checkShape(
  c: Collector,
  table: keyof BackupTables,
  row: unknown,
  index: number,
): row is Record<string, unknown> {
  const where = `Bảng ${TABLE_LABELS[table]}, dòng ${index + 1}`;
  if (!isPlainObject(row)) {
    c.add(`${where}: phải là một đối tượng.`);
    return false;
  }
  const expected: readonly string[] = TABLE_COLUMNS[table];
  const missing = expected.filter((k) => !Object.hasOwn(row, k));
  const extra = Object.keys(row).filter((k) => !expected.includes(k));
  if (missing.length) c.add(`${where}: thiếu trường ${missing.join(", ")}.`);
  if (extra.length) c.add(`${where}: có trường lạ ${extra.join(", ")}.`);
  return missing.length === 0 && extra.length === 0;
}

/**
 * Kiểm tra toàn bộ tệp: định dạng, phiên bản, kiểu/giá trị từng cột (khớp ràng buộc
 * CHECK của DB), ID không trùng, quan hệ khoá ngoại và khoá chống trùng buổi.
 * Ném BackupValidationError với danh sách lỗi tiếng Việt.
 */
export function validateBackup(input: unknown, schemaVersion: number): BackupFile {
  const c = new Collector();
  if (!isPlainObject(input)) throw new BackupValidationError(["Tệp không phải đối tượng JSON."]);

  if (input.format !== BACKUP_FORMAT) {
    throw new BackupValidationError(["Đây không phải tệp sao lưu của Sổ gia sư."]);
  }
  if (input.formatVersion !== BACKUP_FORMAT_VERSION) {
    throw new BackupValidationError([
      typeof input.formatVersion === "number" && input.formatVersion > BACKUP_FORMAT_VERSION
        ? "Tệp sao lưu được tạo bởi phiên bản ứng dụng mới hơn. Hãy cập nhật ứng dụng."
        : "Phiên bản định dạng tệp sao lưu không được hỗ trợ.",
    ]);
  }
  const isLegacy = schemaVersion === 5 && (input.schemaVersion === 2 || input.schemaVersion === 3 || input.schemaVersion === 4);
  if (input.schemaVersion !== schemaVersion && !isLegacy) {
    throw new BackupValidationError([
      typeof input.schemaVersion === "number" && input.schemaVersion > schemaVersion
        ? `Tệp sao lưu dùng cơ sở dữ liệu phiên bản ${input.schemaVersion}, mới hơn ứng dụng (${schemaVersion}). Hãy cập nhật ứng dụng.`
        : `Phiên bản cơ sở dữ liệu trong tệp (${String(input.schemaVersion)}) không khớp ứng dụng (${schemaVersion}).`,
    ]);
  }
  if (!isUtcStamp(input.exportedAt)) c.add("Thiếu hoặc sai thời điểm xuất (exportedAt).");

  const tables = input.tables;
  if (!isPlainObject(tables)) throw new BackupValidationError(["Thiếu phần dữ liệu (tables)."]);
  for (const t of Object.keys(TABLE_COLUMNS) as (keyof BackupTables)[]) {
    if (!Array.isArray(tables[t])) {
      throw new BackupValidationError([`Thiếu danh sách ${TABLE_LABELS[t]} (tables.${t}).`]);
    }
  }
  const extraTables = Object.keys(tables).filter((k) => !Object.hasOwn(TABLE_COLUMNS, k));
  if (extraTables.length) c.add(`Có bảng lạ: ${extraTables.join(", ")}.`);

  // Học viên
  const students = new Map<number, StudentRow>();
  const studentRows = (tables.students as unknown[]).map((row) =>
    (input.schemaVersion === 2 || input.schemaVersion === 3) && isPlainObject(row) && !Object.hasOwn(row, "stop_date") ? { ...row, stop_date: null } : row,
  );
  studentRows.forEach((row, i) => {
    if (c.full || !checkShape(c, "students", row, i)) return;
    const w = `Học viên dòng ${i + 1}`;
    const r = row as StudentRow;
    let ok = true;
    const bad = (m: string) => {
      ok = false;
      c.add(`${w}: ${m}`);
    };
    if (!isId(r.id)) bad("ID không hợp lệ.");
    else if (students.has(r.id)) bad(`ID ${r.id} bị trùng.`);
    if (typeof r.name !== "string" || [...r.name].length < 1 || [...r.name].length > 100) {
      bad("tên phải dài 1–100 ký tự.");
    }
    if (!isMoney(r.fee_per_session)) bad("học phí phải là số nguyên không âm.");
    if (typeof r.start_date !== "string" || !isRealDate(r.start_date)) bad("ngày bắt đầu sai.");
    if (r.stop_date !== null && (typeof r.stop_date !== "string" || !isRealDate(r.stop_date) || r.stop_date < r.start_date)) {
      bad("ngày ngừng học sai.");
    }
    if (!isUtcStamp(r.created_at) || !isUtcStamp(r.updated_at)) bad("mốc thời gian sai.");
    if (ok) students.set(r.id, r);
  });

  // Lịch
  const schedules = new Map<number, ScheduleRow>();
  const scheduleRows = (tables.student_schedules as unknown[]).map((row) =>
    isLegacy && isPlainObject(row) && !Object.hasOwn(row, "calendar_from") ? { ...row, calendar_from: null } : row,
  );
  scheduleRows.forEach((row, i) => {
    if (c.full || !checkShape(c, "student_schedules", row, i)) return;
    const w = `Lịch dòng ${i + 1}`;
    const r = row as ScheduleRow;
    let ok = true;
    const bad = (m: string) => {
      ok = false;
      c.add(`${w}: ${m}`);
    };
    if (!isId(r.id)) bad("ID không hợp lệ.");
    else if (schedules.has(r.id)) bad(`ID ${r.id} bị trùng.`);
    if (!isId(r.student_id)) bad("ID học viên không hợp lệ.");
    else if (!students.has(r.student_id)) bad(`trỏ tới học viên ${r.student_id} không tồn tại.`);
    if (typeof r.weekday !== "number" || !Number.isInteger(r.weekday) || r.weekday < 1 || r.weekday > 7) {
      bad("thứ phải từ 1 đến 7.");
    }
    if (typeof r.start_time !== "string" || !TIME_RE.test(r.start_time)) bad("giờ bắt đầu sai.");
    else if (typeof r.end_time !== "string" || !TIME_RE.test(r.end_time)) bad("giờ kết thúc sai.");
    else if (r.end_time <= r.start_time) bad("giờ kết thúc phải sau giờ bắt đầu.");
    if (!isUtcStamp(r.created_at) || !isUtcStamp(r.updated_at)) bad("mốc thời gian sai.");
    if (r.archived_at !== null && !isUtcStamp(r.archived_at)) bad("thời điểm lưu trữ sai.");
    if (r.effective_from !== null) {
      const m = typeof r.effective_from === "string" ? LOCAL_STAMP_RE.exec(r.effective_from) : null;
      if (!m || !isRealDate(m[1])) bad("thời điểm hiệu lực sai.");
    }
    if (r.calendar_from !== null && (typeof r.calendar_from !== "string" || !isRealDate(r.calendar_from))) {
      bad("ngày bắt đầu hiển thị trên lịch sai.");
    }
    if (ok) schedules.set(r.id, r);
  });

  // Buổi học
  const sessionIds = new Set<number>();
  const perScheduleDate = new Set<string>();
  const sessionRows = (tables.sessions as unknown[]).map((row) =>
    input.schemaVersion === 2 && isPlainObject(row) && !Object.hasOwn(row, "time_unknown")
      ? { ...row, time_unknown: 0 }
      : row,
  );
  sessionRows.forEach((row, i) => {
    if (c.full || !checkShape(c, "sessions", row, i)) return;
    const w = `Buổi học dòng ${i + 1}`;
    const r = row as SessionRow;
    const bad = (m: string) => c.add(`${w}: ${m}`);
    if (!isId(r.id)) bad("ID không hợp lệ.");
    else if (sessionIds.has(r.id)) bad(`ID ${r.id} bị trùng.`);
    else sessionIds.add(r.id);
    if (!isId(r.student_id) || !students.has(r.student_id)) {
      bad(`trỏ tới học viên ${String(r.student_id)} không tồn tại.`);
    }
    const sch = isId(r.schedule_id) ? schedules.get(r.schedule_id) : undefined;
    if (!sch) bad(`trỏ tới lịch ${String(r.schedule_id)} không tồn tại.`);
    else if (sch.student_id !== r.student_id) bad("lịch không thuộc học viên của buổi.");
    if (typeof r.session_date !== "string" || !isRealDate(r.session_date)) bad("ngày học sai.");
    else if (isId(r.schedule_id)) {
      const key = `${r.schedule_id}|${r.session_date}`;
      if (perScheduleDate.has(key)) bad(`trùng buổi cùng lịch ${r.schedule_id} ngày ${r.session_date}.`);
      perScheduleDate.add(key);
    }
    if (typeof r.start_time !== "string" || !TIME_RE.test(r.start_time)) bad("giờ bắt đầu sai.");
    else if (typeof r.end_time !== "string" || !TIME_RE.test(r.end_time)) bad("giờ kết thúc sai.");
    else if (r.end_time <= r.start_time) bad("giờ kết thúc phải sau giờ bắt đầu.");
    if ((r.time_unknown !== 0 && r.time_unknown !== 1) ||
        (r.time_unknown === 1 && r.status === "scheduled")) {
      bad("Cờ thiếu giờ chỉ dùng cho buổi đã xác nhận.");
    }
    if (!isMoney(r.fee)) bad("đơn giá phải là số nguyên không âm.");
    if (r.status !== "scheduled" && r.status !== "taught" && r.status !== "absent") {
      bad("trạng thái phải là scheduled, taught hoặc absent.");
    } else {
      const hasReason = typeof r.absence_reason === "string" && r.absence_reason.trim().length > 0;
      if (r.absence_reason !== null && typeof r.absence_reason !== "string") bad("lý do nghỉ sai kiểu.");
      else if ((r.status === "absent") !== hasReason) {
        bad(r.status === "absent" ? "buổi nghỉ phải có lý do." : "chỉ buổi nghỉ mới có lý do.");
      }
      if (r.confirmed_at !== null && !isUtcStamp(r.confirmed_at)) bad("thời điểm xác nhận sai.");
      else if ((r.status === "scheduled") !== (r.confirmed_at === null)) {
        bad("thời điểm xác nhận không khớp trạng thái.");
      }
    }
    if (!isUtcStamp(r.created_at) || !isUtcStamp(r.updated_at)) bad("mốc thời gian sai.");
  });

  if (c.problems.length) throw new BackupValidationError(c.problems);
  return { ...input, schemaVersion, tables: { ...tables, students: studentRows, student_schedules: scheduleRows, sessions: sessionRows } } as unknown as BackupFile;
}
