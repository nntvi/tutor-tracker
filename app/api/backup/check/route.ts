import { readCheckedBackup } from "@/lib/server/backup-request";
import { handleError } from "@/lib/server/http";

/**
 * Kiểm tra tệp sao lưu, KHÔNG ghi gì. Body = nguyên văn tệp JSON.
 * 200 `{ summary, sha256 }` — sha256 của body, cần gửi lại khi khôi phục.
 * 400 tệp sai (kèm `problems`), 403 không phải loopback/khác trang, 413 quá lớn, 415 không phải JSON.
 */
export async function POST(req: Request) {
  try {
    const r = await readCheckedBackup(req);
    if (!r.ok) return r.response;
    return Response.json({ summary: r.value.summary, sha256: r.value.sha256 });
  } catch (err) {
    return handleError(err);
  }
}
