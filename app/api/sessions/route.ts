import { getSessionOverview } from "@/lib/server/sessions";
import { handleError } from "@/lib/server/http";

/**
 * Sinh bù buổi còn thiếu rồi trả về buổi hôm nay và buổi chờ xác nhận.
 * Client gọi định kỳ (polling nhẹ) để nhắc khi tới giờ kết thúc.
 */
export async function GET() {
  try {
    const { now, today, pending } = getSessionOverview();
    return Response.json(
      { now: { date: now.date, time: now.time, epochMs: now.epochMs }, today, pending },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return handleError(err);
  }
}
