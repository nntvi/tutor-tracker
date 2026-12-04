"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, FileText, UserRound, Wallet, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SessionActions } from "@/components/session-actions";
import type { ReferenceTarget, Session } from "@/lib/sessions/schema";
import { formatDateVi, formatVnd } from "@/lib/students/schema";

export function CalendarLessonButton({ studentId, studentName, date, time, status, color, session, reference }:{
  studentId: number;
  studentName: string;
  date: string;
  time: string;
  status: string;
  color: string;
  session?: Session;
  reference?: ReferenceTarget & { ended: boolean; endTime: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button id={session ? `buoi-${session.id}` : undefined} type="button" aria-haspopup="dialog" onClick={() => {
        setOpen(true);
        dialog.current?.showModal();
      }}
        className={`relative block w-full scroll-m-4 cursor-pointer rounded-md border-l-[3px] px-1.5 py-1 text-left text-xs leading-snug transition-colors [overflow-wrap:anywhere] target:ring-2 target:ring-indigo-600 ${color}`}>
        <span className="block font-semibold">{studentName}</span>
        <span className="block tabular-nums">{time}</span>
        <span className="sr-only">{status}</span>
      </button>
      <dialog ref={dialog} aria-labelledby={title} onClose={() => setOpen(false)} onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-3xl border border-indigo-100 dark:border-indigo-900/60 bg-card p-0 text-slate-950 dark:text-foreground shadow-2xl backdrop:bg-slate-950/45">
        <header className="flex items-center gap-3 border-b border-indigo-100 dark:border-border bg-gradient-to-br from-indigo-100 dark:from-accent via-indigo-50 dark:via-card to-card px-4 py-3 sm:px-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm sm:size-11">
            <UserRound className="size-5 sm:size-6" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 id={title} className="min-w-0 text-xl font-bold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{studentName}</h2>
            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${color}`}>{status}</span>
          </div>
          <Button type="button" variant="ghost" size="icon" className="size-10 rounded-xl" aria-label="Đóng chi tiết buổi học" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </Button>
        </header>

        <div className="space-y-3 p-4 sm:p-5">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-3 rounded-2xl bg-slate-50 dark:bg-muted p-3 sm:gap-4 sm:p-4">
            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-muted-foreground"><CalendarDays className="size-4 shrink-0 text-indigo-700 dark:text-indigo-300" aria-hidden="true" /> Ngày học</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums">{formatDateVi(date)}</dd>
            </div>
            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-muted-foreground"><Clock3 className="size-4 shrink-0 text-indigo-700 dark:text-indigo-300" aria-hidden="true" /> Giờ học</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums">{time}</dd>
            </div>
            {session && (
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-200 dark:border-border pt-3">
                <dt className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-muted-foreground"><Wallet className="size-4 shrink-0 text-indigo-700 dark:text-indigo-300" aria-hidden="true" /> Học phí mỗi buổi</dt>
                <dd className="text-sm font-semibold tabular-nums">{formatVnd(session.fee)}</dd>
              </div>
            )}
          </dl>

          {reference && <p className="text-sm text-muted-foreground">Nếu có buổi học vào ngày này, chọn trạng thái để ghi nhận.</p>}
          {session?.absenceReason && (
            <div className="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-border px-3 py-2.5 text-sm">
              <FileText className="mt-0.5 size-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <p className="min-w-0 [overflow-wrap:anywhere]"><strong>Lý do nghỉ:</strong> {session.absenceReason}</p>
            </div>
          )}
          {open && (session ? (
            <SessionActions sessionId={session.id} status={session.status} ended={session.ended} endTime={session.endTime} roomy />
          ) : reference && (
            <SessionActions reference={{ scheduleId: reference.scheduleId, date: reference.date }} status="scheduled"
              ended={reference.ended} endTime={reference.endTime} roomy />
          ))}
        </div>

        <footer className="border-t border-slate-100 dark:border-border bg-slate-50/60 dark:bg-background/60 px-4 py-3 sm:px-6">
          <Button asChild variant="outline" className="h-auto min-h-11 w-full justify-start rounded-xl px-3 py-2 text-left whitespace-normal">
            <Link href={`/students/${studentId}`} onClick={() => dialog.current?.close()}>
              <UserRound aria-hidden="true" /> Mở hồ sơ học viên <ArrowUpRight className="ml-auto" aria-hidden="true" />
            </Link>
          </Button>
        </footer>
      </dialog>
    </>
  );
}
