import { createStudent, listStudents } from "@/lib/server/students";
import { handleError, jsonError, readJson } from "@/lib/server/http";
import { validateStudentInput } from "@/lib/students/schema";

export async function GET() {
  try {
    return Response.json({ students: listStudents() });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  const parsed = await readJson(req);
  if (!parsed.ok) return jsonError(400, "Body phải là JSON hợp lệ.");

  const result = validateStudentInput(parsed.body);
  if (!result.ok) return jsonError(400, "Dữ liệu học viên không hợp lệ", result.errors);

  try {
    const student = createStudent(result.value);
    return Response.json({ student }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
