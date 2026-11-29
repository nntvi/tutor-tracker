import { connection } from "next/server";

import { BackupPanel } from "@/components/backup-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { currentSummary } from "@/lib/server/backup";
import { getDbPath } from "@/lib/server/db";

export const metadata = { title: "Sao lưu · Sổ gia sư" };

export default async function BackupPage() {
  await connection();
  const current = currentSummary();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Sao lưu</h1>
        <p className="text-muted-foreground text-sm">
          Tệp JSON chứa toàn bộ học viên, lịch (kể cả lịch đã bỏ), buổi học với đơn giá, trạng
          thái và lý do nghỉ.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Tải bản sao lưu</CardTitle>
          <CardDescription>
            Hiện có {current.students} học viên, {current.schedules} lịch, {current.sessions} buổi
            học. Cất tệp ở nơi an toàn (ổ ngoài, iCloud…).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <a href="/api/backup" download>
              Tải xuống (.json)
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Khôi phục từ tệp</CardTitle>
          <CardDescription>
            Tệp được kiểm tra trước; chỉ thay dữ liệu sau khi bạn xác nhận. Nếu có lỗi giữa chừng,
            dữ liệu cũ được giữ nguyên.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BackupPanel current={current} />
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-xs break-all">
        Dữ liệu lưu tại: <code>{getDbPath()}</code>
      </p>
    </main>
  );
}
