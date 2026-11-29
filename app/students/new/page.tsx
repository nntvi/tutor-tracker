import { StudentForm } from "@/components/student-form";
import { Card, CardContent } from "@/components/ui/card";
import { createStudentAction } from "../actions";

export const metadata = { title: "Thêm học viên · Sổ gia sư" };

export default function NewStudentPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Thêm học viên</h1>
      <Card>
        <CardContent>
          <StudentForm action={createStudentAction} cancelHref="/students" />
        </CardContent>
      </Card>
    </main>
  );
}
