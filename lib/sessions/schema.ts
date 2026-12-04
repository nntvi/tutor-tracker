// Kiểu dữ liệu, giờ địa phương và kiểm tra hợp lệ cho buổi học. Tệp thuần (không đụng DB),
// dùng chung cho server và client.

export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";
/** Asia/Ho_Chi_Minh cố định UTC+7 (không có giờ mùa hè từ 1975). */
const APP_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;

export const REASON_MAX_LENGTH = 200;

/** Sự kiện window phát ra sau khi xác nhận buổi, để banner nhắc hỏi lại server ngay. */
export const SESSIONS_CHANGED_EVENT = "tutor-tracker:sessions-changed";

export type SessionStatus = "scheduled" | "taught" | "absent";

export type Session = {
  id: number;
  studentId: number;
  studentName: string;
  scheduleId: number;
  date: string; // "YYYY-MM-DD" theo giờ VN
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  timeUnknown: boolean;
  fee: number; // học phí chụp tại buổi
  status: SessionStatus;
  absenceReason: string | null;
  confirmedAt: string | null;
  /** Mốc kết thúc (epoch ms) để client tự tính khi nào tới giờ nhắc. */
  endsAt: number;
  /** Đã qua giờ kết thúc tại thời điểm server trả dữ liệu. */
  ended: boolean;
};

/** Giờ hiện tại theo Asia/Ho_Chi_Minh. `stamp` dạng "YYYY-MM-DD HH:MM" để so sánh chuỗi. */
export type LocalNow = { date: string; time: string; stamp: string; epochMs: number };

const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function localNow(at: Date = new Date()): LocalNow {
  const p = Object.fromEntries(fmt.formatToParts(at).map((x) => [x.type, x.value]));
  const date = `${p.year}-${p.month}-${p.day}`;
  const time = `${p.hour}:${p.minute}`;
  return { date, time, stamp: `${date} ${time}`, epochMs: at.getTime() };
}

function dateToUtcMs(date: string): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
}

function utcMsToDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return utcMsToDate(dateToUtcMs(date) + days * 86_400_000);
}

/** Thứ ISO: 1 = Thứ 2 ... 7 = Chủ nhật. */
export function isoWeekday(date: string): number {
  const d = new Date(dateToUtcMs(date)).getUTCDay();
  return d === 0 ? 7 : d;
}

/** Epoch ms của một ngày/giờ địa phương VN. */
export function localToEpochMs(date: string, time: string): number {
  return (
    dateToUtcMs(date) +
    (Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))) * 60_000 -
    APP_UTC_OFFSET_MS
  );
}

export const STATUS_LABELS: Record<SessionStatus, string> = {
  scheduled: "Chưa xác nhận",
  taught: "Đã dạy",
  absent: "Nghỉ",
};

export type ReferenceTarget = { scheduleId: number; date: string };

export type ConfirmInput = { status: "taught"; reason: null } | { status: "absent"; reason: string };

export type ConfirmValidation =
  | { ok: true; value: ConfirmInput }
  | { ok: false; errors: Record<string, string> };

// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u001f\u007f]/;

/** Kiểm tra yêu cầu xác nhận. Nghỉ bắt buộc có lý do; Đã dạy bỏ qua lý do. */
export function validateConfirmInput(raw: unknown): ConfirmValidation {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (obj.status === "taught") return { ok: true, value: { status: "taught", reason: null } };
  if (obj.status !== "absent") {
    return { ok: false, errors: { status: "Chọn “Đã dạy” hoặc “Nghỉ”." } };
  }
  const reason =
    typeof obj.reason === "string" ? obj.reason.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  if (!reason) return { ok: false, errors: { reason: "Vui lòng nhập lý do nghỉ." } };
  if ([...reason].length > REASON_MAX_LENGTH) {
    return { ok: false, errors: { reason: `Lý do tối đa ${REASON_MAX_LENGTH} ký tự.` } };
  }
  if (CONTROL_RE.test(reason)) return { ok: false, errors: { reason: "Lý do chứa ký tự không hợp lệ." } };
  return { ok: true, value: { status: "absent", reason } };
}
