// Dùng cho scripts/open.mjs để biết server đã sẵn sàng và có đúng là "cùng một app"
// (cùng checkout + cùng tệp DB) hay không. Không mở cơ sở dữ liệu, không lộ đường dẫn:
// chỉ trả về hash rút gọn.
import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";

import { getDbPath } from "@/lib/server/db";

export const dynamic = "force-dynamic";

// PHẢI khớp instanceId() trong scripts/open.mjs.
function instanceId(): string {
  let root = process.cwd();
  try {
    root = realpathSync(/*turbopackIgnore: true*/ root);
  } catch {
    // giữ nguyên cwd
  }
  return createHash("sha256")
    .update(`tutor-tracker\0${root}\0${getDbPath()}`, "utf8")
    .digest("hex")
    .slice(0, 16);
}

export function GET() {
  return Response.json(
    { app: "tutor-tracker", ok: true, instance: instanceId() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
