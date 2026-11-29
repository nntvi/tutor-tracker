// Sao lưu / khôi phục toàn bộ dữ liệu. Chỉ import từ code chạy trên server.

import { createHash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

import { getDb, SCHEMA_VERSION, transaction } from "./db";
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  BackupValidationError,
  TABLE_COLUMNS,
  summarize,
  validateBackup,
  type BackupFile,
  type BackupSummary,
  type BackupTables,
} from "@/lib/backup/schema";

// Xoá theo thứ tự con → cha, chèn theo thứ tự cha → con (khoá ngoại RESTRICT).
const INSERT_ORDER = ["students", "student_schedules", "sessions"] as const;

function readTables(db: DatabaseSync): BackupTables {
  const read = (t: keyof BackupTables) =>
    db.prepare(`SELECT ${TABLE_COLUMNS[t].join(", ")} FROM ${t} ORDER BY id`).all();
  return {
    students: read("students"),
    student_schedules: read("student_schedules"),
    sessions: read("sessions"),
  } as unknown as BackupTables;
}

/**
 * Chụp toàn bộ dữ liệu trong MỘT transaction đọc: cả ba bảng cùng một snapshot (WAL),
 * ghi đồng thời từ tiến trình khác không làm lệch quan hệ giữa các bảng.
 */
export function exportBackup(): BackupFile {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const tables = readTables(db);
    db.exec("COMMIT");
    return {
      format: BACKUP_FORMAT,
      formatVersion: BACKUP_FORMAT_VERSION,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      tables,
    };
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // giữ lỗi gốc
    }
    throw err;
  }
}

/** Số lượng dữ liệu hiện có (cho trang Sao lưu). */
export function currentSummary(): BackupSummary {
  const b = exportBackup();
  return summarize(b.tables, b.exportedAt);
}

export function sha256(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** Phân tích + kiểm tra văn bản JSON của tệp sao lưu. Không ghi gì. */
export function checkBackupText(text: string): { backup: BackupFile; summary: BackupSummary } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupValidationError(["Tệp không phải JSON hợp lệ."]);
  }
  const backup = validateBackup(parsed, SCHEMA_VERSION);
  return { backup, summary: summarize(backup.tables, backup.exportedAt) };
}

/**
 * Thay TOÀN BỘ dữ liệu hiện tại bằng tệp sao lưu (đã kiểm tra) trong một transaction ghi.
 * Lỗi bất kỳ (kể cả ràng buộc CHECK/UNIQUE của SQLite hay foreign_key_check) đều rollback,
 * dữ liệu cũ giữ nguyên. Bản tóm tắt được tính NGAY TRONG transaction, nên sau COMMIT
 * không còn bước đọc DB nào có thể lỗi rồi bị báo nhầm là "đã rollback".
 */
export function restoreBackup(backup: BackupFile): BackupSummary {
  const db = getDb();
  return transaction(db, () => {
    for (const t of [...INSERT_ORDER].reverse()) db.exec(`DELETE FROM ${t}`);
    for (const t of INSERT_ORDER) {
      const cols = TABLE_COLUMNS[t];
      const stmt = db.prepare(
        `INSERT INTO ${t} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
      );
      for (const row of backup.tables[t] as unknown as Record<string, string | number | null>[]) {
        stmt.run(...cols.map((c) => row[c]));
      }
    }
    const fk = db.prepare("PRAGMA foreign_key_check").all();
    if (fk.length > 0) {
      throw new BackupValidationError(["Dữ liệu trong tệp vi phạm quan hệ giữa các bảng."]);
    }
    return summarize(readTables(db), new Date().toISOString());
  });
}
