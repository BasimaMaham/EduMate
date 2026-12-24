import { Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyNotes, NoteGrid, Pager } from "@/components/note-card";
import { requireMember } from "@/lib/account";
import { listNotes, PAGE_SIZE } from "@/lib/notes";
import { createClient } from "@/lib/supabase/server";
import { courseCode, pageNumber } from "@/lib/text";

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  return { title: courseCode((await params).slug) };
}

export default async function CoursePage({ params, searchParams }: PageProps<"/courses/[slug]">) {
  await requireMember();
  const { slug } = await params;
  const page = pageNumber((await searchParams).page);
  const code = courseCode(slug);
  if (!/^[A-Z]{2,6} \d{3}[A-Z]?$/.test(code)) notFound();
  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses").select("id, code, title, credit_hours, cross_listed, department:departments(name)")
    .or(`code.eq."${code}",cross_listed.cs.{"${code}"}`).maybeSingle();
  if (!course) notFound();
  const { notes, total } = await listNotes({ courseId: course.id, page });
  const uploadHref = `/upload?course=${course.id}`;

  return (
    <>
      <Link href="/courses" className="text-link text-sm">All courses</Link>
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{[course.code, ...course.cross_listed].join(" / ")}: {course.title}</h1>
          <p className="text-muted">
            {course.department.name}{course.credit_hours && `, ${course.credit_hours} credit hours`}
          </p>
        </div>
        <Link href={uploadHref} className="btn-primary"><Upload aria-hidden className="size-5" /> Upload for this course</Link>
      </div>
      {notes.length > 0 ? <NoteGrid notes={notes} /> : (
        <EmptyNotes title="No notes for this course yet" text="Be the first to share some." href={uploadHref} action="Upload notes" />
      )}
      <Pager page={page} total={total} pageSize={PAGE_SIZE} path={`/courses/${slug}`} params={{}} />
    </>
  );
}
