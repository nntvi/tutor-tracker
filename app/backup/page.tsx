import { CloudDownload } from "lucide-react";
import { connection } from "next/server";

import { BackupPanel } from "@/components/backup-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { currentSummary } from "@/lib/server/backup";

export const metadata = { title: "Sao lưu · Sổ gia sư" };

export default async function BackupPage() {
  await connection();
  const current = currentSummary();

  return (
    <main className="mx-auto flex max-w-[112rem] flex-col gap-6 px-4 py-8 sm:px-8 lg:px-10">
      <header className="flex flex-col gap-1">
        <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight"><span className="grid size-11 place-items-center rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-200"><CloudDownload className="size-6" aria-hidden="true" /></span>Sao lưu</h1>
        <p className="text-muted-foreground text-sm">
          Dùng khi đổi máy, cài lại app hoặc cần lấy lại dữ liệu. Tải bản sao và cất ở nơi khác;
          sau đó dùng tệp đó để khôi phục học viên, lịch và các buổi đã ghi.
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
    </main>
  );
}
