"use client";

import { useId, useRef, useState } from "react";
import { Check, Copy, MessageSquareText, X } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ParentMessage({ name, message }: { name: string; message: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLTextAreaElement>(null);
  const title = useId();
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setManual(false);
    } catch {
      content.current?.focus();
      content.current?.select();
      setManual(true);
    }
  }

  return (
    <>
      <Button type="button" size="sm" variant="outline" aria-label={`Soạn tin nhắn cho ${name}`} aria-haspopup="dialog"
        onClick={() => { setCopied(false); setManual(false); dialog.current?.showModal(); }}>
        <MessageSquareText aria-hidden="true" /> Tin nhắn
      </Button>
      <dialog ref={dialog} aria-labelledby={title}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl border bg-card p-5 text-left text-foreground shadow-2xl backdrop:bg-slate-950/50">
        <header className="mb-3 flex items-center justify-between gap-2">
          <h3 id={title} className="text-lg font-semibold">Tin nhắn gửi phụ huynh</h3>
          <Button type="button" size="icon" variant="ghost" aria-label="Đóng tin nhắn" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </Button>
        </header>
        <textarea ref={content} readOnly value={message} rows={6} aria-label="Nội dung tin nhắn"
          className="w-full resize-y rounded-xl border border-input bg-background p-3 text-sm" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="button" onClick={copy}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} Sao chép</Button>
          <span role="status" className="text-sm text-muted-foreground">{copied ? "Đã sao chép." : manual ? "Đã chọn nội dung. Nhấn ⌘C hoặc Ctrl+C để sao chép." : ""}</span>
        </div>
      </dialog>
    </>
  );
}
