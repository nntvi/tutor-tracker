import { exportBackup } from "@/lib/server/backup";
import { handleError, requireLoopback } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Tải xuống toàn bộ dữ liệu dạng JSON (snapshot nhất quán trong một transaction đọc). */
export async function GET(req: Request) {
  const denied = requireLoopback(req);
  if (denied) return denied;
  try {
    const backup = exportBackup();
    // Tên tệp theo giờ Việt Nam: so-gia-su-YYYY-MM-DD-HHmm.json
    const local = new Date(Date.parse(backup.exportedAt) + 7 * 3600_000).toISOString();
    const name = `so-gia-su-${local.slice(0, 10)}-${local.slice(11, 13)}${local.slice(14, 16)}.json`;
    return new Response(JSON.stringify(backup, null, 2) + "\n", {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
