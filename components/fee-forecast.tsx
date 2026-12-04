"use client";

import { useState } from "react";
import { CalendarDays, Clock3, Plus, Trash2, UserRound, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FeeSummaryTable } from "@/components/fee-summary-table";
import { TimeField } from "@/components/ui/time-field";
import { Input, NativeSelect } from "@/components/ui/input";
import { countWeeklySessions } from "@/lib/billing/forecast";
import { addDays } from "@/lib/sessions/schema";
import { monthRange, parseMonth, type FeeRow } from "@/lib/billing/schema";
import { formatDateVi, formatVnd, NAME_MAX_LENGTH, SCHEDULES_MAX, validateStudentInput, WEEKDAYS, WEEKDAY_LABELS, type Student } from "@/lib/students/schema";

type Slot = { id: string; weekday: string; startTime: string; endTime: string };
type Draft = { id: number; name: string; fee: string; startDate: string; slots: Slot[] };

const emptySlot = (): Slot => ({ id: crypto.randomUUID(), weekday: "", startTime: "", endTime: "" });
const fieldClass = "h-11 min-w-0 bg-card";
const labelClass = "grid min-w-0 gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300";

export function FeeForecast({ students, initialMonth, today }: {
  students: Student[];
  initialMonth: string;
  today: string;
}) {
  const [month, setMonth] = useState(initialMonth);
  const [includeSaved, setIncludeSaved] = useState(true);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [nextId, setNextId] = useState(-1);

  function updateDraft(id: number, change: (draft: Draft) => Draft) {
    setDrafts((current) => current.map((draft) => draft.id === id ? change(draft) : draft));
  }

  function updateSlot(draftId: number, slotId: string, patch: Partial<Slot>) {
    updateDraft(draftId, (draft) => ({
      ...draft,
      slots: draft.slots.map((slot) => slot.id === slotId ? { ...slot, ...patch } : slot),
    }));
  }

  const selected = parseMonth(month);
  const range = selected ? monthRange(selected) : null;
  const from = range && range.from < today ? today : range?.from;
  const to = range?.to;
  const rows: FeeRow[] = [];

  function estimate(studentId: number, student: Pick<Student, "name" | "feePerSession" | "startDate">, slots: ReadonlyArray<{ weekday: Student["schedules"][number]["weekday"] }>) {
    if (!from || !to) return;
    const sessions = slots.reduce((count, slot) => count + countWeeklySessions(from, to, student.startDate, slot.weekday), 0);
    if (sessions > 0) rows.push({ studentId, studentName: student.name, sessions, total: sessions * student.feePerSession });
  }

  if (includeSaved) {
    for (const student of students) {
      if (!from || !to) continue;
      const last = student.stopDate && student.stopDate <= to ? addDays(student.stopDate, -1) : to;
      const sessions = student.schedules.reduce((count, slot) => {
        let first = student.startDate;
        if (slot.effectiveFrom) {
          const date = slot.effectiveFrom.slice(0, 10);
          const effectiveDay = slot.endTime <= slot.effectiveFrom.slice(11) ? addDays(date, 1) : date;
          if (effectiveDay > first) first = effectiveDay;
        }
        return count + countWeeklySessions(from, last, first, slot.weekday);
      }, 0);
      if (sessions > 0) rows.push({ studentId: student.id, studentName: student.name, sessions, total: sessions * student.feePerSession });
    }
  }

  const validations = drafts.map((draft) => validateStudentInput({
    name: draft.name,
    feePerSession: draft.fee,
    startDate: draft.startDate,
    schedules: draft.slots.map(({ weekday, startTime, endTime }) => ({ weekday, startTime, endTime })),
  }));
  drafts.forEach((draft, index) => {
    const validation = validations[index];
    if (validation.ok) estimate(draft.id, validation.value, validation.value.schedules);
  });

  const incomplete = validations.filter((result) => !result.ok).length;
  const sessions = rows.reduce((total, row) => total + row.sessions, 0);
  const total = rows.reduce((total, row) => total + row.total, 0);

  function addDraft() {
    const firstSlot = emptySlot();
    setDrafts((current) => [...current, {
      id: nextId, name: "", fee: "", startDate: from && to && from <= to ? from : today, slots: [firstSlot],
    }]);
    setNextId(nextId - 1);
  }

  return (
    <section aria-label="Dự tính học phí" className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
      <div className="min-w-0 space-y-4">
        <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-card p-4 shadow-sm sm:p-5">
          <label className={labelClass}>
            <span className="flex items-center gap-2"><CalendarDays className="size-4 text-indigo-700 dark:text-indigo-300" aria-hidden="true" /> Tháng dự tính</span>
            <Input className={fieldClass} type="month" min={today.slice(0, 7)} max="2100-12" value={month}
              onChange={(event) => setMonth(event.target.value)} />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            <input type="checkbox" className="size-4 accent-indigo-700" checked={includeSaved}
              onChange={(event) => setIncludeSaved(event.target.checked)} />
            Tính cả lịch đã lưu
          </label>
        </header>

        {drafts.map((draft, index) => {
          const validation = validations[index];
          const errors = validation.ok ? {} : validation.errors;
          return (
            <fieldset key={draft.id} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-border bg-card shadow-sm">
              <legend className="sr-only">Học viên thử {index + 1}</legend>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 dark:border-indigo-900/60 bg-indigo-50 dark:bg-indigo-950/45 px-4 py-3 sm:px-5">
                <h3 className="flex min-w-0 items-center gap-2 font-semibold text-indigo-950 dark:text-indigo-100 [overflow-wrap:anywhere]">
                  <UserRound className="size-5 shrink-0 text-indigo-700 dark:text-indigo-300" aria-hidden="true" /> {draft.name.trim() || "Học viên thử"}
                </h3>
                <Button type="button" variant="ghost" size="sm" className="min-h-10 text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950/80 hover:text-rose-800 dark:hover:text-rose-200"
                  aria-label={`Xóa học viên thử ${index + 1}`} onClick={() => setDrafts((current) => current.filter((item) => item.id !== draft.id))}>
                  <Trash2 aria-hidden="true" /> Xóa
                </Button>
              </div>

              <div className="space-y-5 p-4 sm:p-5">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  <label className={labelClass}>Tên học viên
                    <Input className={fieldClass} placeholder="Ví dụ: Kim" maxLength={NAME_MAX_LENGTH} value={draft.name}
                      onChange={(event) => updateDraft(draft.id, (item) => ({ ...item, name: event.target.value }))} />
                  </label>
                  <label className={labelClass}>Học phí mỗi buổi
                    <Input className={fieldClass} inputMode="numeric" placeholder="300.000 đ" value={draft.fee}
                      aria-invalid={!!draft.fee && !!errors.feePerSession}
                      onChange={(event) => updateDraft(draft.id, (item) => ({ ...item, fee: event.target.value }))} />
                    {draft.fee && errors.feePerSession && <span className="text-xs text-rose-700 dark:text-rose-200">{errors.feePerSession}</span>}
                  </label>
                  <label className={labelClass}>Ngày áp dụng
                    <Input className={fieldClass} type="date" value={draft.startDate}
                      onChange={(event) => updateDraft(draft.id, (item) => ({ ...item, startDate: event.target.value }))} />
                  </label>
                </div>

                <div className="space-y-3">
                  <h4 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-foreground">
                    <Clock3 className="size-5 text-indigo-700 dark:text-indigo-300" aria-hidden="true" /> Khung giờ hằng tuần
                  </h4>
                  {draft.slots.map((slot, slotIndex) => {
                    const number = slotIndex + 1;
                    const prefix = `schedules.${slotIndex}`;
                    const hourError = slot.startTime && slot.endTime && (errors[`${prefix}.startTime`] || errors[`${prefix}.endTime`]);
                    return (
                      <div key={slot.id} className="rounded-xl border border-slate-200 dark:border-border bg-slate-50 dark:bg-background p-3">
                        <div className="grid items-end gap-2.5 sm:grid-cols-[minmax(7rem,1.15fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                          <label className={`${labelClass} grid-cols-[minmax(0,1fr)_auto] items-center sm:grid-cols-1`}>
                            <span>Thứ</span>
                            <NativeSelect className={fieldClass} aria-label={`Thứ của khung giờ ${number}`} value={slot.weekday}
                              onChange={(event) => updateSlot(draft.id, slot.id, { weekday: event.target.value })}>
                              <option value="">Chọn thứ</option>
                              {WEEKDAYS.map((day) => <option key={day} value={day}>{WEEKDAY_LABELS[day]}</option>)}
                            </NativeSelect>
                          </label>
                          <div className="col-span-1 grid min-w-0 grid-cols-2 gap-2.5 sm:contents">
                            <div className={labelClass}>
                              <span>Bắt đầu</span>
                              <TimeField label={`Bắt đầu khung giờ ${number}`} value={slot.startTime}
                                onChange={(value) => updateSlot(draft.id, slot.id, { startTime: value })} />
                            </div>
                            <div className={labelClass}>
                              <span>Kết thúc</span>
                              <TimeField label={`Kết thúc khung giờ ${number}`} value={slot.endTime}
                                invalid={!!hourError}
                                onChange={(value) => updateSlot(draft.id, slot.id, { endTime: value })} />
                            </div>
                          </div>
                          <Button type="button" variant="ghost" size="icon" className="size-11 justify-self-end text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950/80 hover:text-rose-800 dark:hover:text-rose-200"
                            aria-label={`Xóa khung giờ ${number}`} disabled={draft.slots.length === 1}
                            onClick={() => updateDraft(draft.id, (item) => ({ ...item, slots: item.slots.filter((entry) => entry.id !== slot.id) }))}>
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </div>
                        {hourError && <p className="mt-2 text-xs text-rose-700 dark:text-rose-200">{hourError}</p>}
                      </div>
                    );
                  })}
                  <Button type="button" variant="outline" disabled={draft.slots.length >= SCHEDULES_MAX} onClick={() => {
                    const slot = emptySlot();
                    updateDraft(draft.id, (item) => ({ ...item, slots: [...item.slots, slot] }));
                  }}>
                    <Plus aria-hidden="true" /> Thêm khung giờ
                  </Button>
                </div>
              </div>
            </fieldset>
          );
        })}
        <Button type="button" className="min-h-11" onClick={addDraft}><Plus aria-hidden="true" /> Thêm lịch thử</Button>
      </div>

      <aside className="order-first min-w-0 overflow-hidden rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-card shadow-sm lg:sticky lg:top-4 lg:order-last">
        <div aria-live="polite" className="space-y-2 bg-gradient-to-br from-indigo-950 dark:from-indigo-900 to-violet-900 dark:to-accent p-5 text-white">
          <h2 className="flex items-center gap-2 font-medium text-indigo-100"><Wallet className="size-5" aria-hidden="true" /> Dự tính học phí</h2>
          <p className="text-3xl font-bold tabular-nums [overflow-wrap:anywhere]">{formatVnd(total)}</p>
          <p className="text-sm text-indigo-100">
            {sessions} buổi {from && to && from <= to && <>· {formatDateVi(from)} – {formatDateVi(to)}</>}
          </p>
        </div>
        <div className="space-y-3 p-4 sm:p-5">
          <div className="overflow-x-auto">
            <FeeSummaryTable summary={{ from: from ?? "", to: to ?? "", rows, sessions, total }}
              sessionLabel="Số buổi" showTotal={false} empty="Chưa có buổi nào trong khoảng dự tính." />
          </div>
          {incomplete > 0 && <p className="rounded-lg bg-amber-50 dark:bg-amber-950/55 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            {incomplete} lịch thử chưa được tính. Điền đủ thông tin và giờ của từng thứ để cập nhật tổng.
          </p>}
          <p className="text-xs text-slate-600 dark:text-muted-foreground">Lịch thử dùng để xem trước và không được lưu vào lịch dạy.</p>
        </div>
      </aside>
    </section>
  );
}
