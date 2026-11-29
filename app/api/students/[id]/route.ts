import { getStudent, updateStudent } from "@/lib/server/students";
import { handleError, jsonError, parseIdParam, readJson } from "@/lib/server/http";
import { validateStudentInput } from "@/lib/students/schema";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const id = parseIdParam((await params).id);
  if (id === null) return jsonError(404, "Không tìm thấy học viên.");
  try {
    const student = getStudent(id);
    if (!student) return jsonError(404, "Không tìm thấy học viên.");
    return Response.json({ student });
  } catch (err) {
    return handleError(err);
  }
}

/**
 * Thay thế toàn bộ thông tin học viên. Gửi kèm `id` của lịch cũ để giữ nguyên ID;
 * lịch cũ không có trong danh sách sẽ bị lưu trữ (archived).
 */
export async function PUT(req: Request, { params }: Ctx) {
  const id = parseIdParam((await params).id);
  if (id === null) return jsonError(404, "Không tìm thấy học viên.");

  const parsed = await readJson(req);
  if (!parsed.ok) return jsonError(400, "Body phải là JSON hợp lệ.");

  const result = validateStudentInput(parsed.body);
  if (!result.ok) return jsonError(400, "Dữ liệu học viên không hợp lệ", result.errors);

  try {
    const student = updateStudent(id, result.value);
    if (!student) return jsonError(404, "Không tìm thấy học viên.");
    return Response.json({ student });
  } catch (err) {
    return handleError(err);
  }
}
