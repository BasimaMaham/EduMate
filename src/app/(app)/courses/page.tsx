import { Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { requireMember } from "@/lib/account";
import { type CourseItem, listDepartments } from "@/lib/notes";
import { courseSlug, matchesWords } from "@/lib/text";

export const metadata: Metadata = { title: "Courses" };

const countText = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

const CourseList = ({ courses }: { courses: CourseItem[] }) => (
  <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {courses.map((course) => (
      <li key={course.id}>
        <Link
          href={`/courses/${courseSlug(course.code)}`} prefetch={false}
          className="card block h-full p-4 hover:border-link"
        >
          <span className="flex justify-between gap-3 text-sm">
            <span className="font-medium text-link">{course.codes.join(" / ")}</span>
            <span className="shrink-0 text-muted">{countText(course.noteCount, "note")}</span>
          </span>
          <span className="mt-1 block">{course.title}</span>
        </Link>
      </li>
    ))}
  </ul>
);

export default async function CoursesPage({ searchParams }: PageProps<"/courses">) {
  await requireMember();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const departments = await listDepartments();
  const department = query ? undefined : departments.find(({ code }) => code === params.department);
  const all = [...new Map(departments.flatMap(({ courses }) => courses).map((course) => [course.id, course])).values()];
  const found = all.filter((course) => {
    const codes = course.codes.join(" ");
    return matchesWords(query, `${codes} ${codes.replace(/([A-Z]) /g, "$1")} ${course.title}`);
  });

  return (
    <>
      {department && <Link href="/courses" className="text-link text-sm">All departments</Link>}
      <h1 className="text-2xl font-semibold">{department?.name ?? "Courses"}</h1>
      <p className="mb-6 text-muted">
        {department ? countText(department.courses.length, "course") : `${countText(all.length, "course")} from the FCCU catalog`}
      </p>
      {!department && (
        <Form action="/courses" role="search" className="mb-6 flex max-w-2xl gap-3">
          <div className="relative grow">
            <Search aria-hidden className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
            <input
              key={query} type="search" name="q" aria-label="Search courses" defaultValue={query} maxLength={100}
              placeholder="Course code or title" className="field pl-10"
            />
          </div>
          <button type="submit" className="btn-secondary">Search</button>
        </Form>
      )}
      {department ? <CourseList courses={department.courses} /> : query ? (
        <>
          <p role="status" className="mb-4 text-sm text-muted">
            {countText(found.length, "course")} found{found.length > 60 && ", showing the first 60"}.{" "}
            <Link href="/courses" className="text-link">Show all departments</Link>
          </p>
          <CourseList courses={found.slice(0, 60)} />
        </>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {departments.map(({ code, name, courses }) => (
            <li key={code}>
              <Link href={`/courses?department=${code}`} prefetch={false} className="card block h-full p-4 hover:border-link">
                <span className="block font-medium">{name}</span>
                <span className="mt-1 block text-sm text-muted">
                  {countText(courses.length, "course")},{" "}
                  {countText(courses.reduce((sum, course) => sum + course.noteCount, 0), "note")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
