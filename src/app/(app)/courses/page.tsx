import type { Metadata } from "next";
import Link from "next/link";
import { requireMember } from "@/lib/account";
import { listCourses } from "@/lib/notes";
import { courseSlug } from "@/lib/text";

export const metadata: Metadata = { title: "Courses" };

export default async function CoursesPage() {
  await requireMember();
  const departments = await listCourses();
  return (
    <>
      <h1 className="text-2xl font-semibold">Courses</h1>
      <p className="mb-6 text-muted">Pick a course to see its notes</p>
      <div className="space-y-8">
        {departments.filter(({ courses }) => courses.length > 0).map(({ code, name, courses }) => (
          <section key={code} aria-labelledby={`department-${code}`}>
            <h2 id={`department-${code}`} className="mb-3 text-lg font-semibold">{name}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {courses.map((course) => {
                const count = course.notes[0]?.count ?? 0;
                return (
                  <li key={course.id}>
                    <Link href={`/courses/${courseSlug(course.code)}`} className="card block h-full p-4 hover:border-link">
                      <span className="flex justify-between gap-3 text-sm">
                        <span className="font-medium text-link">{course.code}</span>
                        <span className="text-muted">{count} {count === 1 ? "note" : "notes"}</span>
                      </span>
                      <span className="mt-1 block">{course.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
