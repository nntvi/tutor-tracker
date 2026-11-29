import { restoreBackup } from "@/lib/server/backup";
import { readCheckedBackup } from "@/lib/server/backup-request";
import { jsonError } from "@/lib/server/http";
import { BackupValidationError } from "@/lib/backup/schema";

/**
 * THAY THẾ toàn bộ dữ liệu bằng tệp sao lưu. Body = nguyên văn tệp JSON đã qua
 * /api/backup/check; header `X-Backup-Sha256` = sha256 nhận được từ bước kiểm tra,
 * để chỉ khôi phục đúng tệp người dùng đã xem và xác nhận (header tuỳ biến cũng buộc
 * trình duyệt preflight, thêm một lớp chống gửi chéo).
 * Kiểm tra lại toàn bộ rồi ghi trong một transaction; lỗi thì rollback, dữ liệu cũ giữ nguyên.
 */
export async function POST(req: Request) {
  const expected = req.headers.get("x-backup-sha256")?.trim().toLowerCase();
  if (!expected || !/^[0-9a-f]{64}$/.test(expected)) {
    return jsonError(428, "Thiếu mã xác nhận tệp. Hãy kiểm tra tệp trước khi khôi phục.");
  }
  try {
    const r = await readCheckedBackup(req);
    if (!r.ok) return r.response;
    if (r.value.sha256 !== expected) {
      return jsonError(409, "Tệp đã thay đổi sau khi kiểm tra. Hãy chọn và kiểm tra lại.");
    }
    const summary = restoreBackup(r.value.backup);
    return Response.json({ restored: true, summary });
  } catch (err) {
    if (err instanceof BackupValidationError) {
      return Response.json(
        { error: "Khôi phục thất bại, dữ liệu cũ được giữ nguyên.", problems: err.problems },
        { status: 400 },
      );
    }
    console.error(err);
    return jsonError(500, "Khôi phục thất bại, dữ liệu cũ được giữ nguyên.");
  }
}
