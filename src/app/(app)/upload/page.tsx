import type { Metadata } from "next";
import { requireMember } from "@/lib/account";
import { recentTerms } from "@/lib/note-options";
import { listDepartments } from "@/lib/notes";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Upload notes" };

export default async function UploadPage({ searchParams }: PageProps<"/upload">) {
  const account = await requireMember();
  const { course } = await searchParams;
  const departments = await listDepartments();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">Upload notes</h1>
      <UploadForm
        userId={account.id} terms={recentTerms()} courseId={typeof course === "string" ? course : ""}
        departments={departments.map(({ name, courses }) => ({
          name, courses: courses.map(({ id, codes, title }) => ({ id, label: `${codes.join(" / ")}: ${title}` })),
        }))}
      />
    </div>
  );
}
