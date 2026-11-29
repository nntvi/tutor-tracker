import { StudentValidationError } from "@/lib/students/schema";

export function parseIdParam(raw: string): number | null {
  if (!/^[1-9]\d{0,15}$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) ? n : null;
}

export async function readJson(req: Request): Promise<{ ok: true; body: unknown } | { ok: false }> {
  try {
    return { ok: true, body: await req.json() };
  } catch {
    return { ok: false };
  }
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function hostnameOf(host: string): string {
  // "127.0.0.1:3000" → "127.0.0.1"; "[::1]:3000" → "[::1]"
  return host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.split(":")[0];
}

/**
 * Chỉ cho phép request gửi tới địa chỉ loopback và (nếu trình duyệt có gửi) đến từ chính
 * trang của app. Chặn trang web khác gửi chéo và DNS rebinding. Trả về Response lỗi hoặc null.
 * Lưu ý: kiểm tra Host không thay cho việc bind 127.0.0.1 (npm run open đã làm việc đó).
 */
export function requireLoopback(req: Request): Response | null {
  const host = req.headers.get("host")?.toLowerCase() ?? "";
  if (!LOOPBACK_HOSTS.has(hostnameOf(host))) {
    return jsonError(403, "Chỉ dùng được thao tác này trên máy đang chạy ứng dụng (localhost).");
  }
  const origin = req.headers.get("origin");
  if (origin !== null && origin.toLowerCase() !== `http://${host}`) {
    return jsonError(403, "Yêu cầu đến từ trang khác bị từ chối.");
  }
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin" && site !== "none") {
    return jsonError(403, "Yêu cầu đến từ trang khác bị từ chối.");
  }
  return null;
}

export function requireJsonContentType(req: Request): Response | null {
  const ct = req.headers.get("content-type")?.toLowerCase() ?? "";
  if (!/^application\/json\s*(;|$)/.test(ct)) {
    return jsonError(415, "Body phải là JSON (Content-Type: application/json).");
  }
  return null;
}

/** Đọc body dạng văn bản UTF-8, dừng sớm nếu vượt `maxBytes`. */
export async function readTextLimited(
  req: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; reason: "too_large" | "unreadable" }> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, reason: "too_large" };
  if (!req.body) return { ok: true, text: "" };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
    const text = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
    return { ok: true, text };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}

export function jsonError(status: number, message: string, errors?: Record<string, string>) {
  return Response.json({ error: message, ...(errors ? { errors } : {}) }, { status });
}

/** Chuyển lỗi validate thành 400, lỗi khác thành 500 (không lộ chi tiết). */
export function handleError(err: unknown) {
  if (err instanceof StudentValidationError) {
    return jsonError(400, err.message, err.errors);
  }
  console.error(err);
  return jsonError(500, "Lỗi máy chủ.");
}
