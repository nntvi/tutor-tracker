// Phần chung của POST /api/backup/check và /api/backup/restore:
// chặn gửi chéo (loopback + Content-Type JSON), giới hạn dung lượng, kiểm tra tệp.

import { BACKUP_MAX_BYTES, BACKUP_MAX_MB, BackupValidationError, type BackupFile, type BackupSummary } from "@/lib/backup/schema";
import { checkBackupText, sha256 } from "./backup";
import { jsonError, readTextLimited, requireJsonContentType, requireLoopback } from "./http";

export type CheckedBackup = { backup: BackupFile; summary: BackupSummary; sha256: string };

export async function readCheckedBackup(
  req: Request,
): Promise<{ ok: true; value: CheckedBackup } | { ok: false; response: Response }> {
  const denied = requireLoopback(req) ?? requireJsonContentType(req);
  if (denied) return { ok: false, response: denied };

  const body = await readTextLimited(req, BACKUP_MAX_BYTES);
  if (!body.ok) {
    return {
      ok: false,
      response:
        body.reason === "too_large"
          ? jsonError(413, `Tệp quá lớn (tối đa ${BACKUP_MAX_MB} MB).`)
          : jsonError(400, "Không đọc được tệp (phải là văn bản UTF-8)."),
    };
  }
  try {
    const { backup, summary } = checkBackupText(body.text);
    return { ok: true, value: { backup, summary, sha256: sha256(body.text) } };
  } catch (err) {
    if (err instanceof BackupValidationError) {
      return {
        ok: false,
        response: Response.json(
          { error: "Tệp sao lưu không hợp lệ.", problems: err.problems },
          { status: 400 },
        ),
      };
    }
    throw err;
  }
}
