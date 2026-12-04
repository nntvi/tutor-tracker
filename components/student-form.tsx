"use client";

import { useActionState, useEffect, useId, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TimeField } from "@/components/ui/time-field";
import { Input, Label, NativeSelect } from "@/components/ui/input";
import type { StudentFormState } from "@/app/students/actions";
import { isoWeekday } from "@/lib/sessions/schema";
import { WEEKDAYS, WEEKDAY_LABELS, type Student } from "@/lib/students/schema";

type Row = {
  key: string; // khoá React ổn định
  id?: number; // ID lịch đã lưu (giữ khi sửa)
  weekday: string;
  startTime: string;
  endTime: string;
};

let counter = 0;
const newKey = () => `new-${++counter}`;

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-destructive text-xs">{msg}</p> : null;
}

export function StudentForm({
  action,
  student,
  initialDate,
  cancelHref,
  onCancel,
  onSaved,
}: {
  action: (state: StudentFormState, formData: FormData) => Promise<StudentFormState>;
  student?: Student;
  initialDate?: string;
  cancelHref?: string;
  onCancel?: () => void;
  onSaved?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [name, setName] = useState(student?.name ?? "");
  const [fee, setFee] = useState(student ? String(student.feePerSession) : "");
  const [startDate, setStartDate] = useState(student?.startDate ?? initialDate ?? "");
  const [rows, setRows] = useState<Row[]>(() =>
    student
      ? student.schedules.map((s) => ({
          key: `id-${s.id}`,
          id: s.id,
          weekday: String(s.weekday),
          startTime: s.startTime,
          endTime: s.endTime,
        }))
      : [{ key: newKey(), weekday: initialDate ? String(isoWeekday(initialDate)) : "1", startTime: "18:00", endTime: "19:30" }],
  );

  const fields = useId();

  useEffect(() => {
    if (state.saved) onSaved?.();
  }, [state, onSaved]);

  const errors = state.errors ?? {};
  const schedulesJson = JSON.stringify(
    rows.map(({ id, weekday, startTime, endTime }) => ({ id, weekday, startTime, endTime })),
  );

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  return (
    <form action={formAction} aria-busy={pending} className="flex flex-col gap-5" noValidate>
      {state.message && (
        <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border px-3 py-2 text-sm">
          {state.message}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor={fields + "-name"}>Tên học viên</Label>
        <Input
          id={fields + "-name"}
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          aria-invalid={!!errors.name}
          required
        />
        <FieldError msg={errors.name} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={fields + "-feePerSession"}>Học phí mỗi buổi (VND)</Label>
          <Input
            id={fields + "-feePerSession"}
            name="feePerSession"
            inputMode="numeric"
            placeholder="200000"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            aria-invalid={!!errors.feePerSession}
            required
          />
          <FieldError msg={errors.feePerSession} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={fields + "-startDate"}>Ngày bắt đầu</Label>
          <Input
            id={fields + "-startDate"}
            name="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-invalid={!!errors.startDate}
            required
          />
          <FieldError msg={errors.startDate} />
        </div>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">Lịch học hằng tuần</legend>
        <input type="hidden" name="schedules" value={schedulesJson} />
        {rows.map((r, i) => {
          const rowErr =
            errors[`schedules.${i}.weekday`] ||
            errors[`schedules.${i}.startTime`] ||
            errors[`schedules.${i}.endTime`] ||
            errors[`schedules.${i}.id`];
          return (
            <div key={r.key} className="flex flex-col gap-1">
              <div className="grid items-end gap-2 rounded-xl border bg-background p-3 [grid-template-columns:minmax(0,1fr)_auto] sm:[grid-template-columns:8rem_minmax(0,1fr)_auto]">
                <div className="col-start-1 row-start-1 grid min-w-0 gap-1">
                  <span className="text-xs font-medium text-muted-foreground">Thứ</span>
                  <NativeSelect
                    aria-label={`Thứ của lịch ${i + 1}`}
                    className="h-11 rounded-xl bg-card"
                    value={r.weekday}
                    onChange={(e) => updateRow(r.key, { weekday: e.target.value })}
                    aria-invalid={!!errors[`schedules.${i}.weekday`]}
                  >
                    {WEEKDAYS.map((d) => (
                      <option key={d} value={d}>
                        {WEEKDAY_LABELS[d]}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="col-span-2 row-start-2 grid min-w-0 grid-cols-2 gap-2 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                  <div className="grid min-w-0 gap-1">
                    <span className="text-xs font-medium text-muted-foreground">Bắt đầu</span>
                    <TimeField label={`Giờ bắt đầu lịch ${i + 1}`} value={r.startTime}
                      onChange={(value) => updateRow(r.key, { startTime: value })}
                      invalid={!!errors[`schedules.${i}.startTime`]} />
                  </div>
                  <div className="grid min-w-0 gap-1">
                    <span className="text-xs font-medium text-muted-foreground">Kết thúc</span>
                    <TimeField label={`Giờ kết thúc lịch ${i + 1}`} value={r.endTime}
                      onChange={(value) => updateRow(r.key, { endTime: value })}
                      invalid={!!errors[`schedules.${i}.endTime`]} />
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="col-start-2 row-start-1 size-11 sm:col-start-3 text-red-700 dark:text-red-200 hover:bg-red-50 dark:hover:bg-red-950/55 hover:text-red-800 dark:hover:text-red-200"
                  aria-label={`Xoá lịch ${i + 1}`}
                  disabled={!student && rows.length <= 1}
                  onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                >
                  <Trash2 />
                </Button>
              </div>
              <FieldError msg={rowErr} />
            </div>
          );
        })}
        {rows.length === 0 && <p className="text-sm text-slate-600 dark:text-muted-foreground">Chưa có lịch hằng tuần.</p>}
        <FieldError msg={errors.schedules} />
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setRows((rs) => [
                ...rs,
                { key: newKey(), weekday: "1", startTime: "18:00", endTime: "19:30" },
              ])
            }
          >
            <Plus /> Thêm lịch
          </Button>
        </div>
      </fieldset>

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Đang lưu…" : "Lưu"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" disabled={pending} onClick={onCancel}>Huỷ</Button>
        ) : cancelHref && (
          <Button asChild variant="ghost"><Link href={cancelHref}>Huỷ</Link></Button>
        )}
      </div>
    </form>
  );
}
