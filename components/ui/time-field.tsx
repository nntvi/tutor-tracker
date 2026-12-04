"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Clock3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const times = (length: number) => Array.from({ length }, (_, index) => String(index).padStart(2, "0"));
const hours = times(24);
const minutes = times(60);
const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function TimeField({ value, onChange, label, invalid, className }: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  invalid?: boolean;
  className?: string;
}) {
  const id = useId();
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [hour, setHour] = useState("18");
  const [minute, setMinute] = useState("00");

  useEffect(() => {
    if (!open) return;
    for (const list of panel.current?.querySelectorAll<HTMLElement>("[data-time-options]") ?? []) {
      const selected = list.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (selected) list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2;
    }
  }, [open]);

  function choose() {
    const popover = panel.current;
    const anchor = field.current;
    if (!popover?.showPopover || !anchor) {
      input.current?.focus();
      return;
    }
    if (popover.matches(":popover-open")) {
      popover.hidePopover();
      return;
    }

    const [hh, mm] = validTime.test(value) ? value.split(":") : ["18", "00"];
    setHour(hh);
    setMinute(mm);

    const rect = anchor.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const openAbove = below < 290 && above > below;
    const width = Math.min(282, window.innerWidth - 24);
    popover.style.width = `${width}px`;
    popover.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))}px`;
    popover.style.maxHeight = `${Math.max(120, openAbove ? above : below)}px`;
    popover.style.top = openAbove ? "auto" : `${rect.bottom + 6}px`;
    popover.style.bottom = openAbove ? `${window.innerHeight - rect.top + 6}px` : "auto";
    popover.showPopover();
  }

  function normalize(raw: string) {
    const short = /^(\d{1,2}):(\d{2})$/.exec(raw);
    const digits = /^(\d{1,2})(\d{2})$/.exec(raw);
    const match = short ?? digits;
    return match ? `${match[1].padStart(2, "0")}:${match[2]}` : raw;
  }

  return (
    <div ref={field} className={cn(
      "flex h-11 min-w-0 items-center rounded-xl border border-input bg-card shadow-xs transition-colors hover:border-primary/60 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
      invalid && "border-destructive",
      className,
    )}>
      <input ref={input} type="text" aria-label={label} aria-invalid={invalid || undefined} placeholder="HH:MM"
        inputMode="numeric" maxLength={5} autoComplete="off"
        className="min-w-0 flex-1 bg-transparent py-2 pl-2.5 text-sm font-semibold tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground sm:pl-3"
        value={value}
        onChange={(event) => {
          const next = event.target.value.replace(/[^0-9:]/g, "");
          onChange(/^\d{4}$/.test(next) ? normalize(next) : next);
        }}
        onBlur={(event) => onChange(normalize(event.target.value))}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && event.altKey) {
            event.preventDefault();
            choose();
          }
        }}
      />
      <Button ref={trigger} type="button" variant="ghost" size="icon" className="mr-0.5 size-8 shrink-0 rounded-lg"
        aria-label={`Chọn ${label.toLocaleLowerCase("vi")}`} aria-haspopup="dialog" aria-controls={id} aria-expanded={open} onClick={choose}>
        <Clock3 aria-hidden="true" />
      </Button>
      <div id={id} ref={panel} popover="auto" role="dialog" aria-label={`Chọn ${label.toLocaleLowerCase("vi")}`}
        onToggle={(event) => setOpen(event.currentTarget.matches(":popover-open"))}
        className="fixed m-0 overflow-auto rounded-2xl border border-button-border bg-popover p-3 text-popover-foreground shadow-xl">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold">Chọn giờ</span>
          <span className="rounded-lg bg-button-soft px-2.5 py-1 text-sm font-bold tabular-nums text-primary">{hour}:{minute}</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { label: "Giờ", options: hours, selected: hour, select: setHour },
            { label: "Phút", options: minutes, selected: minute, select: setMinute },
          ].map((group) => (
            <div key={group.label} className="min-w-0">
              <p className="mb-1 px-1 text-xs font-medium text-muted-foreground">{group.label}</p>
              <div data-time-options className="relative grid max-h-36 grid-cols-2 gap-1 overflow-y-auto rounded-xl border bg-background p-1">
                {group.options.map((option) => (
                  <button type="button" key={option} aria-label={`${option} ${group.label.toLocaleLowerCase("vi")}`}
                    aria-pressed={group.selected === option} onClick={() => group.select(option)}
                    className="min-h-8 cursor-pointer rounded-lg text-sm font-medium tabular-nums transition-colors hover:bg-button-soft hover:text-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary-hover">
                    {option}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <Button type="button" className="mt-3 w-full rounded-xl" onClick={() => {
          onChange(`${hour}:${minute}`);
          panel.current?.hidePopover();
          trigger.current?.focus();
        }}>
          <Check aria-hidden="true" /> Áp dụng
        </Button>
      </div>
    </div>
  );
}
