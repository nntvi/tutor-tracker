import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function Pagination({ current, last, path }: { current: number; last: number; path: string }) {
  if (last <= 1) return null;
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 border-t bg-slate-50 dark:bg-background px-4 py-3" aria-label="Phân trang">
      <span className="tabular-nums text-slate-700 dark:text-slate-300">Trang {current} / {last}</span>
      <div className="flex gap-2">
        {current > 1 && (
          <Button asChild variant="outline">
            <Link href={`${path}?page=${current - 1}`}><ChevronLeft aria-hidden="true" /> Trước</Link>
          </Button>
        )}
        {current < last && (
          <Button asChild variant="outline">
            <Link href={`${path}?page=${current + 1}`}>Sau <ChevronRight aria-hidden="true" /></Link>
          </Button>
        )}
      </div>
    </nav>
  );
}
