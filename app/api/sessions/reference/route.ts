import { handleError, jsonError, parseIdParam, readJson, requireJsonContentType, requireLoopback } from "@/lib/server/http";
import { confirmReferenceSession } from "@/lib/server/sessions";
import { validateConfirmInput } from "@/lib/sessions/schema";
import { isValidDate } from "@/lib/students/schema";

export async function POST(req: Request) {
  const rejection = requireLoopback(req) ?? requireJsonContentType(req);
  if (rejection) return rejection;
  const parsed = await readJson(req);
  if (!parsed.ok || !parsed.body || typeof parsed.body !== "object") return jsonError(400, "Dữ liệu xác nhận không hợp lệ.");

  const raw = parsed.body as Record<string, unknown>;
  const scheduleId = typeof raw.scheduleId === "number" ? parseIdParam(String(raw.scheduleId)) : null;
  if (scheduleId === null || typeof raw.date !== "string" || !isValidDate(raw.date)) {
    return jsonError(400, "Lịch tham chiếu hoặc ngày học không hợp lệ.");
  }
  const result = validateConfirmInput(raw);
  if (!result.ok) return jsonError(400, "Dữ liệu xác nhận không hợp lệ.", result.errors);
  try {
    const out = confirmReferenceSession(scheduleId, raw.date, result.value);
    if (out.kind === "not_found") return jsonError(404, "Không tìm thấy lịch tham chiếu.");
    if (out.kind === "not_ended") return jsonError(409, `Chỉ xác nhận được sau giờ kết thúc (${out.endTime}).`);
    return Response.json({ session: out.session, changed: out.changed });
  } catch (err) {
    return handleError(err);
  }
}
