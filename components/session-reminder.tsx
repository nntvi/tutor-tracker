"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { formatDateVi } from "@/lib/students/schema";
import { SESSIONS_CHANGED_EVENT, type Session } from "@/lib/sessions/schema";

const POLL_MS = 30_000; // hỏi server (đồng thời sinh bù buổi mới)
const TICK_MS = 10_000; // tự tính lại giữa các lần hỏi, để nhắc đúng giờ kết thúc

type Overview = { now: { epochMs: number }; today: Session[]; pending: Session[] };

/**
 * Nhắc trong app khi buổi tới giờ kết thúc mà chưa xác nhận. Chỉ dùng polling khi tab
 * đang mở, không cần quyền thông báo của hệ điều hành. Khi danh sách buổi đổi, gọi
 * router.refresh() để các trang server (Tổng quan, học viên) tự cập nhật.
 */
export function SessionReminder() {
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState<Overview | null>(null);
  const [offset, setOffset] = useState(0); // giờ server - giờ trình duyệt
  const [clock, setClock] = useState(() => Date.now());
  const [failed, setFailed] = useState(false);
  const lastSig = useRef<string | null>(null);
  const seenDue = useRef<Set<number> | null>(null);
  const [justDue, setJustDue] = useState<number[]>([]);
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/sessions", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as Overview;
      setOffset(json.now.epochMs - Date.now());
      setData(json);
      setClock(Date.now());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const id = setInterval(poll, POLL_MS);
    const tick = setInterval(() => setClock(Date.now()), TICK_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") poll();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener(SESSIONS_CHANGED_EVENT, poll);
    return () => {
      clearInterval(id);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener(SESSIONS_CHANGED_EVENT, poll);
    };
  }, [poll]);

  // Lần đầu và sau mỗi lần điều hướng (vd. vừa sửa lịch), hỏi lại ngay.
  useEffect(() => {
    poll();
  }, [pathname, poll]);

  const serverNow = clock + offset;
  const all = data ? dedupe([...data.pending, ...data.today]) : [];
  const due = all
    .filter((s) => s.status === "scheduled" && s.endsAt <= serverNow)
    .sort((a, b) => a.endsAt - b.endsAt);
  const dueIds = due.map((s) => s.id);

  const sig = data
    ? JSON.stringify([dueIds, data.today.map((s) => [s.id, s.status])])
    : null;

  useEffect(() => {
    if (sig === null) return;
    // Buổi vừa chuyển sang "chờ xác nhận" khi tab đang mở → nhấn mạnh trong banner.
    if (seenDue.current === null) {
      seenDue.current = new Set(dueIds);
    } else {
      const fresh = dueIds.filter((id) => !seenDue.current!.has(id));
      if (fresh.length) setJustDue((prev) => [...prev, ...fresh]);
      seenDue.current = new Set(dueIds);
    }
    if (lastSig.current !== null && lastSig.current !== sig) {
      // Không làm mới khi đang nhập form để khỏi mất dữ liệu đang gõ.
      const p = pathRef.current;
      if (!p.endsWith("/edit") && !p.endsWith("/new")) router.refresh();
    }
    lastSig.current = sig;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  // Số buổi chờ xác nhận trên tiêu đề tab.
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = due.length ? `(${due.length}) ${base}` : base;
  }, [due.length, pathname]);

  if (failed && !data) return null;
  if (due.length === 0) return null;

  const fresh = due.filter((s) => justDue.includes(s.id));
  const target = fresh.at(-1) ?? due[0];
  const targetMonth = target.date.slice(0, 7);
  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-300 dark:border-amber-400/25 bg-amber-50 dark:bg-amber-400/[0.07] text-amber-950 dark:text-amber-100"
    >
      <div className="mx-auto flex max-w-[112rem] flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm sm:px-8 lg:px-10">
        <p>
          {fresh.length > 0 ? (
            <>
              <strong>Đã tới giờ kết thúc:</strong>{" "}
              {fresh
                .slice(-3)
                .map((s) => `${s.studentName} · ${formatDateVi(s.date)} · ${s.startTime}–${s.endTime}`)
                .join(", ")}
              {due.length > fresh.length && ` · tổng ${due.length} buổi chờ xác nhận`}
            </>
          ) : (
            <>
              <strong>{due.length} buổi chờ xác nhận</strong> (đã qua giờ kết thúc)
            </>
          )}
        </p>
        <Link
          href={`/?month=${targetMonth}#buoi-${target.id}`}
          className="font-medium underline underline-offset-4"
          onClick={() => setJustDue([])}
        >
          Xác nhận ngay
        </Link>
      </div>
    </div>
  );
}

function dedupe(list: Session[]): Session[] {
  const m = new Map<number, Session>();
  for (const s of list) m.set(s.id, s);
  return [...m.values()];
}
