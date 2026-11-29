"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Label, NativeSelect } from "@/components/ui/input";
import type { StudentFormState } from "@/app/students/actions";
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
  cancelHref,
}: {
  action: (state: StudentFormState, formData: FormData) => Promise<StudentFormState>;
  student?: Student;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [name, setName] = useState(student?.name ?? "");
  const [fee, setFee] = useState(student ? String(student.feePerSession) : "");
  const [startDate, setStartDate] = useState(student?.startDate ?? "");
  const [rows, setRows] = useState<Row[]>(() =>
    student && student.schedules.length > 0
      ? student.schedules.map((s) => ({
          key: `id-${s.id}`,
          id: s.id,
          weekday: String(s.weekday),
          startTime: s.startTime,
          endTime: s.endTime,
        }))
      : [{ key: newKey(), weekday: "1", startTime: "18:00", endTime: "19:30" }],
  );

  const errors = state.errors ?? {};
  const schedulesJson = JSON.stringify(
    rows.map(({ id, weekday, startTime, endTime }) => ({ id, weekday, startTime, endTime })),
  );

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {state.message && (
        <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border px-3 py-2 text-sm">
          {state.message}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Tên học viên</Label>
        <Input
          id="name"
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
          <Label htmlFor="feePerSession">Học phí mỗi buổi (VND)</Label>
          <Input
            id="feePerSession"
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
          <Label htmlFor="startDate">Ngày bắt đầu</Label>
          <Input
            id="startDate"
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
              <div className="flex flex-wrap items-center gap-2">
                <NativeSelect
                  aria-label={`Thứ của lịch ${i + 1}`}
                  className="w-32"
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
                <Input
                  type="time"
                  aria-label={`Giờ bắt đầu lịch ${i + 1}`}
                  className="w-32"
                  value={r.startTime}
                  onChange={(e) => updateRow(r.key, { startTime: e.target.value })}
                  aria-invalid={!!errors[`schedules.${i}.startTime`]}
                />
                <span className="text-muted-foreground text-sm">đến</span>
                <Input
                  type="time"
                  aria-label={`Giờ kết thúc lịch ${i + 1}`}
                  className="w-32"
                  value={r.endTime}
                  onChange={(e) => updateRow(r.key, { endTime: e.target.value })}
                  aria-invalid={!!errors[`schedules.${i}.endTime`]}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Xoá lịch ${i + 1}`}
                  disabled={rows.length <= 1}
                  onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                >
                  <Trash2 />
                </Button>
              </div>
              <FieldError msg={rowErr} />
            </div>
          );
        })}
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
        <Button asChild variant="ghost">
          <Link href={cancelHref}>Huỷ</Link>
        </Button>
      </div>
    </form>
  );
}
