// Kiểu dữ liệu và kiểm tra hợp lệ cho học viên. Tệp này thuần (không đụng DB),
// dùng chung cho server action, API route và nhãn hiển thị phía client.

/** Thứ trong tuần theo ISO: 1 = Thứ 2 ... 7 = Chủ nhật. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  1: "Thứ 2",
  2: "Thứ 3",
  3: "Thứ 4",
  4: "Thứ 5",
  5: "Thứ 6",
  6: "Thứ 7",
  7: "Chủ nhật",
};

export const NAME_MAX_LENGTH = 100;
export const FEE_MAX = 100_000_000; // VND mỗi buổi
export const SCHEDULES_MAX = 14;

export type Schedule = {
  id: number;
  weekday: Weekday;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  effectiveFrom: string | null;
  calendarFrom: string | null; // Hiển thị tham chiếu trước ngày có hiệu lực
};

export type Student = {
  id: number;
  name: string;
  feePerSession: number; // VND, số nguyên
  startDate: string; // "YYYY-MM-DD"
  stopDate: string | null; // Ngày đầu tiên không còn học
  schedules: Schedule[];
  createdAt: string;
  updatedAt: string;
};

/** Lịch đã qua kiểm tra. `id` có nghĩa là sửa lịch cũ (giữ nguyên ID), không có là lịch mới. */
export type ScheduleInput = {
  id?: number;
  weekday: Weekday;
  startTime: string;
  endTime: string;
};

export type StudentInput = {
  name: string;
  feePerSession: number;
  startDate: string;
  schedules: ScheduleInput[];
};

/** Lỗi theo trường, ví dụ "name", "schedules", "schedules.0.endTime". */
export type FieldErrors = Record<string, string>;

export type ValidationResult =
  | { ok: true; value: StudentInput }
  | { ok: false; errors: FieldErrors };

export class StudentValidationError extends Error {
  constructor(public readonly errors: FieldErrors) {
    super("Dữ liệu học viên không hợp lệ");
    this.name = "StudentValidationError";
  }
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
// "200000", "200.000", "200,000", "200 000"
const FEE_RE = /^(\d+|\d{1,3}([., ]\d{3})+)$/;
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u001f\u007f]/;

export function parseFee(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) ? raw : null;
  }
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!FEE_RE.test(s)) return null;
  const n = Number(s.replace(/[., ]/g, ""));
  return Number.isSafeInteger(n) ? n : null;
}

export function isValidDate(s: string): boolean {
  const m = DATE_RE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 2000 || y > 2100) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === mo - 1 &&
    dt.getUTCDate() === d
  );
}

function toMinutes(t: string): number {
  return Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
}

function parseId(raw: unknown): number | undefined | null {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const n = typeof raw === "string" ? Number(raw) : raw;
  return typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** Kiểm tra dữ liệu thô (từ form hoặc JSON). Không tin bất kỳ thứ gì từ client. */
export function validateStudentInput(raw: unknown, { allowEmptySchedules = false } = {}): ValidationResult {
  const errors: FieldErrors = {};
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  // Tên
  let name = "";
  if (typeof obj.name !== "string") {
    errors.name = "Vui lòng nhập tên học viên.";
  } else {
    name = obj.name.normalize("NFC").replace(/\s+/g, " ").trim();
    if (!name) errors.name = "Vui lòng nhập tên học viên.";
    else if ([...name].length > NAME_MAX_LENGTH)
      errors.name = `Tên tối đa ${NAME_MAX_LENGTH} ký tự.`;
    else if (CONTROL_RE.test(name)) errors.name = "Tên chứa ký tự không hợp lệ.";
  }

  // Học phí
  const fee = parseFee(obj.feePerSession);
  if (fee === null) {
    errors.feePerSession = "Học phí phải là số nguyên VND, ví dụ 200000 hoặc 200.000.";
  } else if (fee < 0) {
    errors.feePerSession = "Học phí không được âm.";
  } else if (fee > FEE_MAX) {
    errors.feePerSession = "Học phí vượt quá giới hạn cho phép.";
  }

  // Ngày bắt đầu
  const startDate = typeof obj.startDate === "string" ? obj.startDate.trim() : "";
  if (!isValidDate(startDate)) {
    errors.startDate = "Ngày bắt đầu không hợp lệ (định dạng YYYY-MM-DD).";
  }

  // Lịch học
  const schedules: ScheduleInput[] = [];
  if (!Array.isArray(obj.schedules)) {
    errors.schedules = "Danh sách lịch học không hợp lệ.";
  } else if (obj.schedules.length === 0 && !allowEmptySchedules) {
    errors.schedules = "Cần ít nhất một lịch học.";
  } else if (obj.schedules.length > SCHEDULES_MAX) {
    errors.schedules = `Tối đa ${SCHEDULES_MAX} lịch học.`;
  } else {
    const seenIds = new Set<number>();
    obj.schedules.forEach((item, i) => {
      const s = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const key = `schedules.${i}`;

      const id = parseId(s.id);
      if (id === null) {
        errors[`${key}.id`] = "Mã lịch không hợp lệ.";
      } else if (id !== undefined) {
        if (seenIds.has(id)) errors[`${key}.id`] = "Lịch bị lặp.";
        seenIds.add(id);
      }

      const weekday = typeof s.weekday === "string" ? Number(s.weekday) : s.weekday;
      if (!WEEKDAYS.includes(weekday as Weekday)) {
        errors[`${key}.weekday`] = "Chọn thứ trong tuần.";
      }
      const startTime = typeof s.startTime === "string" ? s.startTime.trim() : "";
      const endTime = typeof s.endTime === "string" ? s.endTime.trim() : "";
      if (!TIME_RE.test(startTime)) errors[`${key}.startTime`] = "Giờ bắt đầu dạng HH:MM.";
      if (!TIME_RE.test(endTime)) errors[`${key}.endTime`] = "Giờ kết thúc dạng HH:MM.";
      else if (TIME_RE.test(startTime) && toMinutes(endTime) <= toMinutes(startTime))
        errors[`${key}.endTime`] = "Giờ kết thúc phải sau giờ bắt đầu.";

      schedules.push({
        ...(typeof id === "number" ? { id } : {}),
        weekday: weekday as Weekday,
        startTime,
        endTime,
      });
    });

    // Chồng giờ trong cùng một thứ
    if (!Object.keys(errors).some((k) => k.startsWith("schedules."))) {
      for (let i = 0; i < schedules.length; i++) {
        for (let j = 0; j < i; j++) {
          const a = schedules[i];
          const b = schedules[j];
          if (
            a.weekday === b.weekday &&
            toMinutes(a.startTime) < toMinutes(b.endTime) &&
            toMinutes(b.startTime) < toMinutes(a.endTime)
          ) {
            errors[`schedules.${i}.startTime`] =
              `Trùng giờ với lịch ${WEEKDAY_LABELS[a.weekday]} ${b.startTime}–${b.endTime}.`;
          }
        }
      }
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { name, feePerSession: fee as number, startDate, schedules },
  };
}

// ---- Định dạng hiển thị ----

const vnd = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function formatVnd(n: number): string {
  return vnd.format(n);
}

export function formatDateVi(iso: string): string {
  const m = DATE_RE.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export function sortSchedules<T extends { weekday: number; startTime: string }>(
  list: T[],
): T[] {
  return [...list].sort(
    (a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime),
  );
}
