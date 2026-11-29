import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { StudentForm } from "@/components/student-form";
import { Card, CardContent } from "@/components/ui/card";
import { parseIdParam } from "@/lib/server/http";
import { getStudent } from "@/lib/server/students";
import { updateStudentAction } from "../../actions";

export const metadata = { title: "Sửa học viên · Sổ gia sư" };

export default async function EditStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const id = parseIdParam((await params).id);
  const student = id === null ? null : getStudent(id);
  if (!student) notFound();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <p className="text-sm">
        <Link href={`/students/${student.id}`} className="text-muted-foreground hover:text-foreground">
          ← {student.name}
        </Link>
      </p>
      <h1 className="text-2xl font-semibold tracking-tight">Sửa học viên</h1>
      <Card>
        <CardContent>
          <StudentForm
            key={student.updatedAt}
            action={updateStudentAction.bind(null, student.id)}
            student={student}
            cancelHref={`/students/${student.id}`}
          />
        </CardContent>
      </Card>
    </main>
  );
}
