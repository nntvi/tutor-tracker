"use client";

import { useCallback, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, X } from "lucide-react";

import { createStudentInlineAction, updateStudentInlineAction } from "@/app/students/actions";
import { Button } from "@/components/ui/button";
import { StudentForm } from "@/components/student-form";
import { formatDateVi, type Student } from "@/lib/students/schema";

export function StudentDialog({ student, compact = false, initialDate }: { student?: Student; compact?: boolean; initialDate?: string }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  function close() {
    if (!dialog.current?.querySelector('form[aria-busy="true"]')) dialog.current?.close();
  }

  const afterSave = useCallback(() => {
    setSaved(true);
    dialog.current?.close();
    router.refresh();
  }, [router]);

  return (
    <>
      <Button
        type="button"
        variant={initialDate ? "ghost" : student ? (compact ? "ghost" : "outline") : "default"}
        size={initialDate ? "icon" : compact ? "sm" : "default"}
        className={initialDate
          ? "size-8 rounded-lg bg-button-soft [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/day:opacity-100 focus-visible:opacity-100"
          : compact ? "min-h-11 min-w-10 px-2" : "min-h-11"}
        aria-label={initialDate ? `Thêm học viên ngày ${formatDateVi(initialDate)}` : student ? `Sửa thông tin ${student.name}` : undefined}
        title={initialDate ? "Thêm học viên" : undefined}
        aria-haspopup="dialog"
        onClick={() => {
          setSaved(false);
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {student ? <Pencil aria-hidden="true" /> : <Plus aria-hidden="true" />}
        <span className={initialDate ? "sr-only" : compact ? "hidden sm:inline" : undefined}>{student ? (compact ? "Sửa" : "Sửa thông tin") : "Thêm học viên"}</span>
      </Button>
      {saved && <span role="status" className="sr-only">Đã lưu thông tin học viên.</span>}
      <dialog
        ref={dialog}
        aria-labelledby={id}
        onClose={() => setOpen(false)}
        onCancel={(event) => {
          if (dialog.current?.querySelector('form[aria-busy="true"]')) event.preventDefault();
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-auto rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-card p-0 text-left text-slate-950 dark:text-foreground shadow-2xl backdrop:bg-slate-950/45"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-card px-4 py-3 sm:px-6">
          <h2 id={id} className="text-xl font-semibold">{student ? "Sửa học viên" : "Thêm học viên"}</h2>
          <Button type="button" variant="ghost" size="icon" aria-label="Đóng biểu mẫu" onClick={close}>
            <X aria-hidden="true" />
          </Button>
        </header>
        {open && (
          <div className="p-4 sm:p-6">
            <StudentForm
              action={student ? updateStudentInlineAction.bind(null, student.id) : createStudentInlineAction}
              student={student}
              initialDate={initialDate}
              onCancel={close}
              onSaved={afterSave}
            />
          </div>
        )}
      </dialog>
    </>
  );
}
