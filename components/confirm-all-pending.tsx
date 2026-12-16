"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SESSIONS_CHANGED_EVENT } from "@/lib/sessions/schema";

/** Đánh dấu "Đã dạy" cho nhiều buổi đã qua giờ kết thúc. Buổi nghỉ vẫn phải xác nhận riêng vì cần lý do. */
export function ConfirmAllPending({ ids }: { ids: number[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (ids.length < 2) return null;

  async function run() {
    if (!window.confirm(`Đánh dấu ${ids.length} buổi đã qua giờ là "Đã dạy"? Buổi nghỉ cần xác nhận riêng.`)) return;
    setBusy(true);
    setError(null);
    let failed = 0;
    for (const id of ids) {
      try {
        const res = await fetch(`/api/sessions/${id}/confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "taught" }),
        });
        if (!res.ok) failed += 1;
      } catch {
        failed += 1;
      }
    }
    window.dispatchEvent(new Event(SESSIONS_CHANGED_EVENT));
    router.refresh();
    if (failed) setError(`${failed} buổi chưa lưu được. Thử lại hoặc xác nhận riêng từng buổi.`);
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={run}>
        <CheckCheck aria-hidden="true" /> {busy ? "Đang lưu…" : `Đã dạy cả ${ids.length} buổi`}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
