"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { BACKUP_MAX_BYTES, BACKUP_MAX_MB, type BackupSummary } from "@/lib/backup/schema";
import { SESSIONS_CHANGED_EVENT } from "@/lib/sessions/schema";

type Checked = { fileName: string; text: string; sha256: string; summary: BackupSummary };

function formatStamp(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
}

function SummaryList({ s }: { s: BackupSummary }) {
  return (
    <ul className="list-disc pl-5 tabular-nums">
      <li>{s.students} học viên</li>
      <li>
        {s.schedules} lịch ({s.archivedSchedules} đã lưu trữ)
      </li>
      <li>
        {s.sessions} buổi học ({s.taughtSessions} đã dạy, {s.absentSessions} nghỉ)
      </li>
    </ul>
  );
}

async function readError(res: Response): Promise<{ error: string; problems: string[] }> {
  const data = (await res.json().catch(() => ({}))) as { error?: string; problems?: string[] };
  return { error: data.error ?? `Lỗi ${res.status}.`, problems: data.problems ?? [] };
}

export function BackupPanel({ current }: { current: BackupSummary }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [error, setError] = useState<{ error: string; problems: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [savedCurrent, setSavedCurrent] = useState(false);
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState<BackupSummary | null>(null);

  function reset() {
    setChecked(null);
    setError(null);
    setAgree(false);
    setSavedCurrent(false);
  }

  async function onFile(file: File | undefined) {
    reset();
    setDone(null);
    if (!file) return;
    if (file.size > BACKUP_MAX_BYTES) {
      setError({ error: `Tệp quá lớn (tối đa ${BACKUP_MAX_MB} MB).`, problems: [] });
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      const res = await fetch("/api/backup/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: text,
      });
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      const data = (await res.json()) as { summary: BackupSummary; sha256: string };
      setChecked({ fileName: file.name, text, sha256: data.sha256, summary: data.summary });
    } catch {
      setError({ error: "Không đọc được tệp hoặc không kết nối được ứng dụng.", problems: [] });
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    if (!checked || !agree) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/backup/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Backup-Sha256": checked.sha256 },
        body: checked.text, // đúng nội dung đã kiểm tra
      });
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      const data = (await res.json()) as { summary: BackupSummary };
      setDone(data.summary);
      reset();
      if (inputRef.current) inputRef.current.value = "";
      window.dispatchEvent(new Event(SESSIONS_CHANGED_EVENT));
      router.refresh();
    } catch {
      // Yêu cầu có thể đã tới server và khôi phục xong trước khi mất kết nối.
      setError({
        error:
          "Mất kết nối trước khi nhận được phản hồi: không chắc việc khôi phục đã xảy ra hay chưa. " +
          "Tải lại trang để xem dữ liệu hiện tại trước khi thử lại.",
        problems: [],
      });
      window.dispatchEvent(new Event(SESSIONS_CHANGED_EVENT));
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 text-sm">
      <label className="flex flex-col gap-2">
        <span className="font-medium">Chọn tệp sao lưu (.json)</span>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          disabled={busy}
          onChange={(e) => onFile(e.target.files?.[0])}
          className="file:bg-secondary file:text-secondary-foreground text-sm file:mr-3 file:rounded-md file:border-0 file:px-3 file:py-1.5"
        />
      </label>

      {busy && !checked && <p className="text-muted-foreground">Đang kiểm tra tệp…</p>}

      {error && (
        <div role="alert" className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border p-3">
          <p className="font-medium">{error.error}</p>
          {error.problems.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {error.problems.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {done && (
        <div role="status" className="rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/55 p-3 text-emerald-900 dark:text-emerald-200">
          <p className="font-medium">Đã khôi phục xong. Dữ liệu hiện tại:</p>
          <SummaryList s={done} />
        </div>
      )}

      {checked && (
        <div className="flex flex-col gap-3 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/55 p-4 text-amber-950 dark:text-amber-200" data-restore-confirm>
          <p className="font-semibold">⚠ Khôi phục sẽ XOÁ và THAY THẾ toàn bộ dữ liệu hiện tại.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="font-medium">Dữ liệu hiện tại (sẽ mất)</p>
              <SummaryList s={current} />
            </div>
            <div>
              <p className="font-medium">
                Tệp “{checked.fileName}” · xuất lúc {formatStamp(checked.summary.exportedAt)}
              </p>
              <SummaryList s={checked.summary} />
            </div>
          </div>
          <p>
            Không thể hoàn tác. Nên lưu bản hiện tại trước:{" "}
            <a
              href="/api/backup"
              download
              onClick={() => setSavedCurrent(true)}
              className="font-medium underline underline-offset-4"
            >
              Tải bản sao lưu hiện tại
            </a>
            {savedCurrent &&
              " — trình duyệt đã được yêu cầu tải về; hãy kiểm tra tệp đã có trong thư mục Tải về trước khi khôi phục."}
          </p>
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
            />
            <span>Tôi hiểu toàn bộ dữ liệu hiện tại sẽ bị thay bằng dữ liệu trong tệp này.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" disabled={!agree || busy} onClick={restore}>
              {busy ? "Đang khôi phục…" : "Thay thế dữ liệu"}
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                reset();
                if (inputRef.current) inputRef.current.value = "";
              }}
            >
              Huỷ
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
