import Link from "next/link";
import { connection } from "next/server";

import { FeeSummaryTable } from "@/components/fee-summary-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatMonthVi, monthOf, parseMonth, shiftMonth } from "@/lib/billing/schema";
import { getMonthSummary, getMonthToDateSummary } from "@/lib/server/billing";
import { formatDateVi } from "@/lib/students/schema";

export const metadata = { title: "Học phí · Sổ gia sư" };

export default async function FeesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const raw = (await searchParams).month;
  const requested = Array.isArray(raw) ? raw[0] : raw;

  const mtd = getMonthToDateSummary();
  const parsed = parseMonth(requested);
  const invalid = requested !== undefined && requested !== "" && parsed === null;
  const month = parsed ?? mtd.month;
  const isCurrent = month === mtd.month;
  const summary = getMonthSummary(month);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Học phí</h1>
        <p className="text-muted-foreground text-sm">
          Chỉ tính buổi “Đã dạy”, theo ngày học và đơn giá đã chụp tại từng buổi.
        </p>
      </header>

      <form method="get" className="flex flex-wrap items-center gap-2" aria-label="Chọn tháng">
        <Button asChild variant="outline" size="sm">
          <Link href={`/fees?month=${shiftMonth(month, -1)}`} aria-label="Tháng trước">
            ← {formatMonthVi(shiftMonth(month, -1))}
          </Link>
        </Button>
        <Input
          type="month"
          name="month"
          defaultValue={month}
          min="2000-01"
          max="2100-12"
          className="w-44"
          aria-label="Tháng"
          required
        />
        <Button type="submit" size="sm">
          Xem
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`/fees?month=${shiftMonth(month, 1)}`} aria-label="Tháng sau">
            {formatMonthVi(shiftMonth(month, 1))} →
          </Link>
        </Button>
        {!isCurrent && (
          <Button asChild variant="ghost" size="sm">
            <Link href="/fees">Tháng này</Link>
          </Button>
        )}
      </form>
      {invalid && (
        <p className="text-destructive text-sm" role="alert">
          Tháng “{requested}” không hợp lệ, đang hiển thị tháng {formatMonthVi(month)}.
        </p>
      )}

      {isCurrent && (
        <Card data-fee-mtd>
          <CardHeader>
            <CardTitle>Từ đầu tháng đến hôm nay</CardTitle>
            <CardDescription>
              {formatDateVi(mtd.from)} – {formatDateVi(mtd.today)} (giờ Việt Nam)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FeeSummaryTable
              summary={mtd}
              empty="Từ đầu tháng đến hôm nay chưa có buổi nào được xác nhận “Đã dạy”."
            />
          </CardContent>
        </Card>
      )}

      <Card data-fee-month={month}>
        <CardHeader>
          <CardTitle>Cả tháng {formatMonthVi(month)}</CardTitle>
          <CardDescription>
            {formatDateVi(summary.from)} – {formatDateVi(summary.to)}
            {month > monthOf(mtd.today) ? " · tháng chưa tới" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FeeSummaryTable
            summary={summary}
            empty={`Tháng ${formatMonthVi(month)} không có buổi nào được xác nhận “Đã dạy”.`}
          />
        </CardContent>
      </Card>
    </main>
  );
}
