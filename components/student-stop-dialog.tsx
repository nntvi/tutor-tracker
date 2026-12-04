"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleStop, X } from "lucide-react";

import { stopStudentAction } from "@/app/students/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function StudentStopDialog({ id, name, startDate, today }: {
  id: number; name: string; startDate: string; today: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button type="button" variant="outline" className="min-h-11" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <CircleStop aria-hidden="true" /> Ngừng học
      </Button>
      <StopForm dialog={dialog} id={id} name={name} startDate={startDate} today={today} />
    </>
  );
}

function StopForm({ dialog, id, name, startDate, today }: {
  dialog: React.RefObject<HTMLDialogElement | null>;
  id: number; name: string; startDate: string; today: string;
}) {
  const router = useRouter();
  const title = useId();
  const [state, action, pending] = useActionState(stopStudentAction.bind(null, id), {});
  const firstDate = startDate > today ? startDate : today;
  const [date, setDate] = useState(firstDate);

  useEffect(() => {
    if (!state.saved) return;
    dialog.current?.close();
    router.refresh();
  }, [state.saved, dialog, router]);

  return (
    <dialog ref={dialog} aria-labelledby={title}
      onClose={() => setDate(firstDate)}
      onCancel={(event) => { if (pending) event.preventDefault(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-slate-950/50">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={title} className="text-xl font-semibold">Ngừng học · {name}</h2>
        <Button type="button" variant="ghost" size="icon" aria-label="Đóng" disabled={pending} onClick={() => dialog.current?.close()}><X aria-hidden="true" /></Button>
      </div>
      <form action={action} className="space-y-4">
        <p className="text-sm text-muted-foreground">Các buổi từ ngày này trở đi sẽ ngừng lên lịch. Những buổi đã xác nhận và học phí của chúng vẫn được lưu.</p>
        <label className="grid gap-1.5 text-sm font-medium">Ngày đầu tiên không còn học
          <Input type="date" name="stopDate" required min={startDate} max="2100-12-31" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        {state.message && <p role="alert" className="text-sm text-destructive">{state.message}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Xác nhận ngừng học"}</Button>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => dialog.current?.close()}>Huỷ</Button>
        </div>
      </form>
    </dialog>
  );
}
