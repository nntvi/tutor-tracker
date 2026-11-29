"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  REASON_MAX_LENGTH,
  SESSIONS_CHANGED_EVENT,
  type SessionStatus,
} from "@/lib/sessions/schema";

/** Nút xác nhận Đã dạy / Nghỉ cho một buổi. Server mới là nơi kiểm tra cuối cùng. */
export function SessionActions({
  sessionId,
  status,
  ended,
  endTime,
}: {
  sessionId: number;
  status: SessionStatus;
  ended: boolean;
  endTime: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [absentOpen, setAbsentOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!ended) {
    return <span className="text-muted-foreground text-xs">Xác nhận được sau {endTime}</span>;
  }

  if (status !== "scheduled" && !editing) {
    return (
      <button
        type="button"
        className="text-muted-foreground hover:text-foreground text-xs underline underline-offset-4"
        onClick={() => setEditing(true)}
      >
        Sửa xác nhận
      </button>
    );
  }

  async function submit(body: { status: "taught" } | { status: "absent"; reason: string }) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        errors?: Record<string, string>;
      };
      if (!res.ok) {
        setError(data.errors?.reason ?? data.errors?.status ?? data.error ?? "Không lưu được.");
        return;
      }
      setEditing(false);
      setAbsentOpen(false);
      setReason("");
      window.dispatchEvent(new Event(SESSIONS_CHANGED_EVENT));
      router.refresh();
    } catch {
      setError("Không kết nối được ứng dụng. Thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={() => submit({ status: "taught" })}>
          Đã dạy
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          aria-expanded={absentOpen}
          onClick={() => setAbsentOpen((v) => !v)}
        >
          Nghỉ…
        </Button>
        {editing && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => setEditing(false)}>
            Huỷ
          </Button>
        )}
      </div>
      {absentOpen && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) {
              setError("Vui lòng nhập lý do nghỉ.");
              return;
            }
            submit({ status: "absent", reason });
          }}
        >
          <Input
            className="h-8 max-w-xs"
            placeholder="Lý do nghỉ (bắt buộc)"
            aria-label="Lý do nghỉ"
            maxLength={REASON_MAX_LENGTH}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-invalid={!!error}
            autoFocus
          />
          <Button size="sm" type="submit" variant="destructive" disabled={busy}>
            Lưu nghỉ
          </Button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
