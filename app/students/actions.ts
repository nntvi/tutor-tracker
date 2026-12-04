"use server";

import { redirect } from "next/navigation";
import { createStudent, stopStudent, updateStudent } from "@/lib/server/students";
import {
  StudentValidationError,
  validateStudentInput,
  type FieldErrors,
} from "@/lib/students/schema";

export type StudentFormState = { errors?: FieldErrors; message?: string; saved?: true };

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

async function saveNewStudent(formData: FormData, redirectOnSave: boolean): Promise<StudentFormState> {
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
  if (redirectOnSave) redirect(`/students/${id}?saved=1`);
  return { saved: true };
}

export async function createStudentAction(_prev: StudentFormState, formData: FormData): Promise<StudentFormState> {
  return saveNewStudent(formData, true);
}

export async function createStudentInlineAction(_prev: StudentFormState, formData: FormData): Promise<StudentFormState> {
  return saveNewStudent(formData, false);
}

export async function updateStudentInlineAction(
  studentId: number,
  _prev: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const result = validateStudentInput(readForm(formData), { allowEmptySchedules: true });
  if (!result.ok) {
    return { errors: result.errors, message: "Vui lòng kiểm tra lại các trường được đánh dấu." };
  }
  try {
    const student = updateStudent(studentId, result.value);
    if (!student) return { message: "Không tìm thấy học viên." };
    return { saved: true };
  } catch (err) {
    return failure(err);
  }
}

export async function updateStudentAction(
  studentId: number,
  prev: StudentFormState,
  formData: FormData,
): Promise<StudentFormState> {
  const result = await updateStudentInlineAction(studentId, prev, formData);
  if (!result.saved) return result;
  redirect(`/students/${studentId}?saved=1`);
}

export async function stopStudentAction(studentId: number, _prev: StudentFormState, formData: FormData): Promise<StudentFormState> {
  const date = formData.get("stopDate");
  try {
    if (typeof date !== "string" || !stopStudent(studentId, date)) {
      return { message: "Không tìm thấy học viên." };
    }
    return { saved: true };
  } catch (err) {
    if (err instanceof StudentValidationError) return { message: err.errors.stopDate };
    return failure(err);
  }
}
