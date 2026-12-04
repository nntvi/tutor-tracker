// Kết nối SQLite (node:sqlite). Chỉ import từ code chạy trên server.
// DB chỉ được mở/khởi tạo khi có request thật, không bao giờ lúc `next build`.

import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const APP_DIR = "tutor-tracker";
const DB_FILE = "tutor-tracker.db";

/** Thư mục dữ liệu người dùng theo hệ điều hành, luôn nằm ngoài repo. */
function defaultDbPath(): string {
  const home = os.homedir();
  let base: string;
  if (process.platform === "darwin") {
    base = path.join(home, "Library", "Application Support");
  } else if (process.platform === "win32") {
    base = process.env.APPDATA || path.join(home, "AppData", "Roaming");
  } else {
    base = process.env.XDG_DATA_HOME || path.join(home, ".local", "share");
  }
  return path.join(base, APP_DIR, DB_FILE);
}

/** Đường dẫn tệp DB. Đặt TUTOR_TRACKER_DB_PATH để dùng DB riêng (ví dụ khi QA). */
export function getDbPath(): string {
  const override = process.env.TUTOR_TRACKER_DB_PATH?.trim();
  return override ? path.resolve(override) : defaultDbPath();
}

// Mỗi phần tử là một bước migration; PRAGMA user_version = số bước đã chạy.
// Chỉ thêm bước mới ở cuối, không sửa bước cũ.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE students (
    id              INTEGER PRIMARY KEY,
    name            TEXT    NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
    fee_per_session INTEGER NOT NULL CHECK (fee_per_session >= 0),
    start_date      TEXT    NOT NULL CHECK (start_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  ) STRICT;

  -- Lịch tuần. Khi sửa học viên, lịch cũ được UPDATE tại chỗ (giữ id);
  -- lịch bị bỏ chỉ đánh dấu archived_at để các buổi học (việc 3) tham chiếu
  -- schedule_id vẫn hợp lệ.
  CREATE TABLE student_schedules (
    id          INTEGER PRIMARY KEY,
    student_id  INTEGER NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    weekday     INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    start_time  TEXT    NOT NULL CHECK (start_time GLOB '[0-2][0-9]:[0-5][0-9]'),
    end_time    TEXT    NOT NULL CHECK (end_time GLOB '[0-2][0-9]:[0-5][0-9]' AND end_time > start_time),
    created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    archived_at TEXT
  ) STRICT;

  CREATE INDEX idx_student_schedules_student
    ON student_schedules(student_id) WHERE archived_at IS NULL;
  `,

  // 2. Buổi học (việc 3).
  `
  -- Thời điểm (giờ Asia/Ho_Chi_Minh, 'YYYY-MM-DD HH:MM') lịch bắt đầu có hiệu lực.
  -- NULL = có hiệu lực từ ngày bắt đầu của học viên (lịch tạo cùng học viên).
  -- Lịch thêm/sửa sau chỉ sinh buổi kết thúc sau thời điểm này, để không suy diễn
  -- lịch mới ngược về quá khứ.
  ALTER TABLE student_schedules ADD COLUMN effective_from TEXT
    CHECK (effective_from IS NULL OR effective_from GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9] [0-2][0-9]:[0-5][0-9]');

  -- Dữ liệu từ việc 2: lịch được thêm hoặc sửa sau khi tạo học viên thì không biết
  -- lịch trước đó ra sao, nên chỉ cho hiệu lực từ lần đổi cuối (updated_at, UTC → +07:00).
  UPDATE student_schedules
     SET effective_from = strftime('%Y-%m-%d %H:%M', updated_at, '+7 hours')
   WHERE julianday(updated_at) >
         (SELECT julianday(s.created_at) FROM students s WHERE s.id = student_schedules.student_id)
         + 2.0 / 86400;

  -- Mỗi buổi chụp lại ngày/giờ/học phí tại lúc sinh; học phí của buổi đã tạo không bao giờ
  -- đổi. Khi đổi lịch, buổi chưa kết thúc theo lịch cũ bị xoá và sinh lại theo lịch mới.
  CREATE TABLE sessions (
    id             INTEGER PRIMARY KEY,
    student_id     INTEGER NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    schedule_id    INTEGER NOT NULL REFERENCES student_schedules(id) ON DELETE RESTRICT,
    session_date   TEXT    NOT NULL CHECK (session_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    start_time     TEXT    NOT NULL CHECK (start_time GLOB '[0-2][0-9]:[0-5][0-9]'),
    end_time       TEXT    NOT NULL CHECK (end_time GLOB '[0-2][0-9]:[0-5][0-9]' AND end_time > start_time),
    fee            INTEGER NOT NULL CHECK (fee >= 0),
    status         TEXT    NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'taught', 'absent')),
    absence_reason TEXT,
    confirmed_at   TEXT,
    created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    CHECK ((status = 'absent') = (absence_reason IS NOT NULL AND length(trim(absence_reason)) > 0)),
    CHECK ((status = 'scheduled') = (confirmed_at IS NULL))
  ) STRICT;

  -- Khoá chống trùng: một lịch chỉ có một buổi mỗi ngày.
  CREATE UNIQUE INDEX uq_sessions_schedule_date ON sessions(schedule_id, session_date);
  CREATE INDEX idx_sessions_date ON sessions(session_date, start_time);
  CREATE INDEX idx_sessions_student_date ON sessions(student_id, session_date);
  CREATE INDEX idx_sessions_pending ON sessions(session_date) WHERE status = 'scheduled';
  `,
  `
  ALTER TABLE sessions ADD COLUMN time_unknown INTEGER NOT NULL DEFAULT 0
    CHECK (time_unknown IN (0, 1) AND (time_unknown = 0 OR status != 'scheduled'));
  `,
  `
  ALTER TABLE students ADD COLUMN stop_date TEXT
    CHECK (stop_date IS NULL OR stop_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]');
  `,
  `
  ALTER TABLE student_schedules ADD COLUMN calendar_from TEXT
    CHECK (calendar_from IS NULL OR calendar_from GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]');
  `,
];

/** Phiên bản lược đồ hiện tại (= PRAGMA user_version sau migration). */
export const SCHEMA_VERSION = MIGRATIONS.length;

/**
 * Đọc user_version và chạy các bước còn thiếu trong CÙNG một transaction ghi
 * (BEGIN IMMEDIATE). Nếu hai process/request khởi tạo cùng lúc, bên sau chờ khoá
 * (busy_timeout), đọc lại version đã được bên trước nâng lên và không chạy lại bước nào.
 */
function migrate(db: DatabaseSync) {
  const readVersion = () =>
    (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;

  if (readVersion() === MIGRATIONS.length) return; // đường nhanh, không cần khoá ghi

  transaction(db, () => {
    const current = readVersion();
    if (current > MIGRATIONS.length) {
      throw new Error(
        `Cơ sở dữ liệu có phiên bản ${current}, mới hơn ứng dụng (${MIGRATIONS.length}). Hãy cập nhật ứng dụng.`,
      );
    }
    for (let v = current; v < MIGRATIONS.length; v++) {
      db.exec(MIGRATIONS[v]);
    }
    db.exec(`PRAGMA user_version = ${MIGRATIONS.length}`);
  });
}

function open(): DatabaseSync {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    throw new Error("Không mở cơ sở dữ liệu trong lúc build.");
  }
  const file = getDbPath();
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    // busy_timeout đặt trước tiên để cả việc chuyển WAL và migration đều chờ khoá
    // thay vì lỗi SQLITE_BUSY khi process khác đang khởi tạo.
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA foreign_keys = ON");
    migrate(db);
  } catch (err) {
    db.close();
    throw err;
  }
  return db;
}

// Giữ một kết nối qua các lần hot-reload ở chế độ dev.
const g = globalThis as unknown as { __tutorTrackerDb?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (!g.__tutorTrackerDb) g.__tutorTrackerDb = open();
  return g.__tutorTrackerDb;
}

/** Chạy fn trong một transaction ghi; lỗi bất kỳ sẽ rollback toàn bộ. */
export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // SQLite có thể đã tự rollback; giữ lỗi gốc.
    }
    throw err;
  }
}
