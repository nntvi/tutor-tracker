import { confirmSession } from "@/lib/server/sessions";
import { handleError, jsonError, parseIdParam, readJson } from "@/lib/server/http";
import { validateConfirmInput } from "@/lib/sessions/schema";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Xác nhận buổi học: `{"status":"taught"}` hoặc `{"status":"absent","reason":"..."}`.
 * - 200 `{ session, changed }` — gửi lặp cùng nội dung trả `changed: false`, không ghi gì.
 * - 400 thiếu/sai dữ liệu (Nghỉ bắt buộc lý do), 404 không có buổi,
 *   409 chưa tới giờ kết thúc, 415 không phải JSON.
 */
export async function POST(req: Request, { params }: Ctx) {
  const id = parseIdParam((await params).id);
  if (id === null) return jsonError(404, "Không tìm thấy buổi học.");

  // Bắt buộc JSON để form từ trang khác không gửi chéo được (simple request).
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return jsonError(415, "Body phải là JSON (Content-Type: application/json).");
  }
  const parsed = await readJson(req);
  if (!parsed.ok) return jsonError(400, "Body phải là JSON hợp lệ.");

  const result = validateConfirmInput(parsed.body);
  if (!result.ok) return jsonError(400, "Dữ liệu xác nhận không hợp lệ", result.errors);

  try {
    const out = confirmSession(id, result.value);
    if (out.kind === "not_found") return jsonError(404, "Không tìm thấy buổi học.");
    if (out.kind === "not_ended") {
      return jsonError(409, `Chỉ xác nhận được sau giờ kết thúc (${out.session.endTime}).`);
    }
    return Response.json({ session: out.session, changed: out.changed });
  } catch (err) {
    return handleError(err);
  }
}
