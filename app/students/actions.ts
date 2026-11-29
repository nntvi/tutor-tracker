"use server";

import { redirect } from "next/navigation";
import { createStudent, updateStudent } from "@/lib/server/students";
import {
  StudentValidationError,
  validateStudentInput,
  type FieldErrors,
} from "@/lib/students/schema";

export type StudentFormState = { errors?: FieldErrors; message?: string };

function readForm(formData: FormData): unknown {
  let schedules: unknown = null;
  try {
    schedules = JSON.parse(String(formData.get("schedules") ?? "null"));
  } catch {
    schedules = null;
  }
  return {
    name: formData.get("name"),
    feePerSession: formData.get("feePerSession"),
    startDate: formData.get("startDate"),
    schedules,
  };
}

function failure(err: unknown): StudentFormState {
  if (err instanceof StudentValidationError) {
    return { errors: err.errors, message: "Vui lòng kiểm tra lại các trường được đánh dấu." };
  }
  console.error(err);
  return { message: "Không lưu được do lỗi máy chủ. Dữ liệu chưa thay đổi." };
}

export async function createStudentAction(
  _prev: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const result = validateStudentInput(readForm(formData));
  if (!result.ok) {
    return { errors: result.errors, message: "Vui lòng kiểm tra lại các trường được đánh dấu." };
  }
  let id: number;
  try {
    id = createStudent(result.value).id;
  } catch (err) {
    return failure(err);
  }
  redirect(`/students/${id}?saved=1`);
}

export async function updateStudentAction(
  studentId: number,
  _prev: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const result = validateStudentInput(readForm(formData));
  if (!result.ok) {
    return { errors: result.errors, message: "Vui lòng kiểm tra lại các trường được đánh dấu." };
  }
  try {
    const student = updateStudent(studentId, result.value);
    if (!student) return { message: "Không tìm thấy học viên." };
  } catch (err) {
    return failure(err);
  }
  redirect(`/students/${studentId}?saved=1`);
}
