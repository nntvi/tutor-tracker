"use client";

import { Check, CircleMinus, PencilLine } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  REASON_MAX_LENGTH,
  SESSIONS_CHANGED_EVENT,
  type SessionStatus,
  type ReferenceTarget,
} from "@/lib/sessions/schema";

/** Nút xác nhận Đã dạy / Nghỉ cho một buổi. Server mới là nơi kiểm tra cuối cùng. */
export function SessionActions({
  sessionId,
  reference,
  status,
  ended,
  endTime,
  roomy = false,
}: {
  status: SessionStatus;
  ended: boolean;
  endTime: string;
  roomy?: boolean;
} & ({ sessionId: number; reference?: never } | { sessionId?: never; reference: ReferenceTarget })) {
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
      <Button type="button" variant="outline" size={roomy ? "default" : "sm"}
        className={roomy ? "min-h-11 rounded-xl" : undefined}
        onClick={() => setEditing(true)}>
        <PencilLine aria-hidden="true" /> Sửa xác nhận
      </Button>
    );
  }

  async function submit(body: { status: "taught" } | { status: "absent"; reason: string }) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(reference ? "/api/sessions/reference" : `/api/sessions/${sessionId}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reference ? { ...body, ...reference } : body),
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
    <div className={roomy ? "space-y-3" : "flex flex-col gap-2"}>
      <div className="flex flex-wrap gap-2">
        <Button size={roomy ? "default" : "sm"} className={roomy ? "min-h-11 rounded-xl" : undefined} disabled={busy} onClick={() => submit({ status: "taught" })}>
          <Check aria-hidden="true" /> Đã dạy
        </Button>
        <Button
          size={roomy ? "default" : "sm"}
          className={roomy ? "min-h-11 rounded-xl" : undefined}
          variant="outline"
          disabled={busy}
          aria-expanded={absentOpen}
          onClick={() => setAbsentOpen((v) => !v)}
        >
          <CircleMinus aria-hidden="true" /> Nghỉ…
        </Button>
        {editing && (
          <Button size={roomy ? "default" : "sm"} variant="ghost" disabled={busy} onClick={() => {
            setEditing(false);
            setAbsentOpen(false);
            setReason("");
            setError(null);
          }}>
            Huỷ
          </Button>
        )}
      </div>
      {absentOpen && (
        <form
          className={roomy ? "flex flex-wrap gap-2 rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/35 p-3" : "flex flex-wrap gap-2"}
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
            className={roomy ? "h-11 flex-[1_1_12rem] bg-card" : "h-8 max-w-xs"}
            placeholder="Lý do nghỉ (bắt buộc)"
            aria-label="Lý do nghỉ"
            maxLength={REASON_MAX_LENGTH}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-invalid={!!error}
            autoFocus
          />
          <Button size={roomy ? "default" : "sm"} className={roomy ? "min-h-11 rounded-xl" : undefined} type="submit" disabled={busy}>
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
