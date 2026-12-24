import { Search, Upload } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { EmptyNotes, NoteGrid, Pager } from "@/components/note-card";
import { requireMember } from "@/lib/account";
import { isKey, NOTE_TYPES, SORTS } from "@/lib/note-options";
import { listNotes, PAGE_SIZE } from "@/lib/notes";
import { createClient } from "@/lib/supabase/server";
import { pageNumber } from "@/lib/text";

export const metadata: Metadata = { title: "Notes" };

export default async function NotesPage({ searchParams }: PageProps<"/">) {
  await requireMember();
  const raw = await searchParams;
  const query = typeof raw.q === "string" ? raw.q.slice(0, 100) : "";
  const type = isKey(NOTE_TYPES, raw.type) ? raw.type : undefined;
  const sort = isKey(SORTS, raw.sort) ? raw.sort : "newest";
  const page = pageNumber(raw.page);

  const supabase = await createClient();
  const { data: departments } = await supabase.from("departments").select("code, name").order("name");
  const department = departments?.find((item) => item.code === raw.department)?.code;
  const { notes, total } = await listNotes({ query, type, department, sort, page });

  const params: Record<string, string> = {
    ...(query && { q: query }), ...(type && { type }), ...(department && { department }),
    ...(sort !== "newest" && { sort }),
  };
  const filtered = Boolean(query || type || department);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Notes</h1>
          <p className="text-muted">Shared by FCCU students</p>
        </div>
        <Link href="/upload" className="btn-primary"><Upload aria-hidden className="size-5" /> Upload notes</Link>
      </div>

      {/* The key resets the fields when the filters change through a link. */}
      <Form
        key={JSON.stringify(params)} action="/" role="search"
        className="card mb-6 grid gap-3 p-4 sm:grid-cols-3 xl:grid-cols-[1fr_auto_auto_auto_auto]"
      >
        <div className="relative sm:col-span-3 xl:col-span-1">
          <Search aria-hidden className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input
            type="search" name="q" aria-label="Search notes" defaultValue={query} maxLength={100}
            placeholder="Title, course or tag" className="field pl-10"
          />
        </div>
        <select name="type" aria-label="Type" defaultValue={type ?? ""} className="field">
          <option value="">All types</option>
          {Object.entries(NOTE_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select name="department" aria-label="Department" defaultValue={department ?? ""} className="field">
          <option value="">All departments</option>
          {departments?.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
        </select>
        <select name="sort" aria-label="Sort by" defaultValue={sort} className="field">
          {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <button type="submit" className="btn-secondary sm:col-span-3 xl:col-span-1">Search</button>
      </Form>

      {filtered && (
        <p role="status" className="mb-4 text-sm text-muted">
          {total} {total === 1 ? "note" : "notes"} found. <Link href="/" className="text-link">Clear filters</Link>
        </p>
      )}
      {notes.length > 0 ? <NoteGrid notes={notes} /> : filtered ? (
        <EmptyNotes title="No notes match" text="Try fewer words, or look through the course list." href="/courses" action="Browse courses" />
      ) : (
        <EmptyNotes title="No notes here yet" text="Be the first to share something useful." href="/upload" action="Upload notes" />
      )}
      <Pager page={page} total={total} pageSize={PAGE_SIZE} path="/" params={params} />
    </>
  );
}
