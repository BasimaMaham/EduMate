import "server-only";
import type { Enums } from "@/lib/database.types";
import type { Sort } from "@/lib/note-options";
import { createClient } from "@/lib/supabase/server";
import { searchWords } from "@/lib/text";

export const PAGE_SIZE = 12;

const CARD_COLUMNS =
  "id, title, type, term, tags, file_name, file_size, download_count, rating_count, rating_avg, hidden_at, created_at, course:courses!inner(code, title, department_code), uploader:profiles!notes_uploader_id_fkey(display_name)";

export type NoteFilters = {
  query?: string;
  type?: Enums<"note_type">;
  department?: string;
  courseId?: number;
  uploaderId?: string;
  sort?: Sort;
  page?: number;
};

export async function listNotes(filters: NoteFilters) {
  const supabase = await createClient();
  let request = supabase.from("notes").select(CARD_COLUMNS, { count: "exact" });
  for (const word of searchWords(filters.query ?? "")) request = request.ilike("search_text", `%${word}%`);
  if (filters.type) request = request.eq("type", filters.type);
  if (filters.department) request = request.eq("course.department_code", filters.department);
  if (filters.courseId) request = request.eq("course_id", filters.courseId);
  // Uploaders and admins may read removed notes. They only belong on the uploader's own list.
  if (filters.uploaderId) request = request.eq("uploader_id", filters.uploaderId);
  else request = request.is("hidden_at", null);

  if (filters.sort === "rating") {
    request = request.order("rating_avg", { ascending: false }).order("rating_count", { ascending: false });
  } else if (filters.sort === "downloads") {
    request = request.order("download_count", { ascending: false });
  }
  const from = ((filters.page ?? 1) - 1) * PAGE_SIZE;
  const { data, count, error } = await request
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + PAGE_SIZE - 1);
  // PostgREST answers a page past the end with this error instead of an empty list.
  if (error?.code === "PGRST103") return { notes: [], total: 0 };
  if (error) throw error;
  return { notes: data, total: count ?? 0 };
}

export type NoteCardData = Awaited<ReturnType<typeof listNotes>>["notes"][number];

/** Every course, grouped by department. Cross-listed courses appear under each of their departments. */
export async function listDepartments() {
  const supabase = await createClient();
  // Courses are nested in departments because the API returns at most 1,000 rows at the top level.
  const { data, error } = await supabase
    .from("departments")
    .select("code, name, courses(id, code, title, cross_listed, notes(count))")
    .is("courses.notes.hidden_at", null)
    .order("name")
    .order("code", { referencedTable: "courses" });
  if (error) throw error;

  const courses = data.flatMap((department) =>
    department.courses.map(({ notes, cross_listed, ...course }) => ({
      ...course, codes: [course.code, ...cross_listed], noteCount: notes[0]?.count ?? 0,
    })),
  );
  return data
    .map(({ code, name }) => ({
      code, name, courses: courses.filter((course) => course.codes.some((item) => item.startsWith(`${code} `))),
    }))
    .filter((department) => department.courses.length > 0);
}

export type CourseItem = Awaited<ReturnType<typeof listDepartments>>[number]["courses"][number];
