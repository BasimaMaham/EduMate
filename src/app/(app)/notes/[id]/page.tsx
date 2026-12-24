import { Download, Eye, Flag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteNote, reportNote, restoreNote } from "@/app/actions";
import { ActionButton, ActionForm } from "@/components/form";
import { Rating, TypeBadge } from "@/components/note-card";
import { RateNote } from "@/components/rate-note";
import { requireMember } from "@/lib/account";
import { canPreview, formatSize } from "@/lib/files";
import { REPORT_REASONS } from "@/lib/note-options";
import { createClient } from "@/lib/supabase/server";
import { courseSlug, timeAgo } from "@/lib/text";

const getNote = cache(async (id: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .select("id, title, description, type, instructor, term, tags, file_name, file_size, download_count, rating_count, rating_avg, hidden_at, created_at, uploader_id, course:courses(code, title), uploader:profiles!notes_uploader_id_fkey(display_name, major, class_year), ratings(stars)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
});

export async function generateMetadata({ params }: PageProps<"/notes/[id]">): Promise<Metadata> {
  return { title: (await getNote((await params).id))?.title ?? "Note" };
}

export default async function NotePage({ params, searchParams }: PageProps<"/notes/[id]">) {
  const account = await requireMember();
  const note = await getNote((await params).id);
  if (!note) notFound();
  const mine = note.uploader_id === account.id;
  const justShared = mine && (await searchParams).shared === "1";
  const details = [
    ["Shared by", `${note.uploader.display_name}, ${note.uploader.major}, ${note.uploader.class_year}`],
    ["Shared", timeAgo(note.created_at)],
    ["Term", note.term],
    ["Instructor", note.instructor],
    ["File", `${note.file_name} (${formatSize(note.file_size)})`],
    ["Downloads", String(note.download_count)],
  ].filter(([, value]) => value);

  return (
    <div className="mx-auto max-w-3xl">
      {justShared && (
        <p role="status" className="mb-4 rounded-lg border border-green-600 bg-green-500/10 p-3">
          Your notes are live. Thank you for sharing.
        </p>
      )}
      {note.hidden_at && (
        <div className="mb-4 space-y-3 rounded-lg border border-danger p-3">
          <p>An admin removed this note after a report. Other students cannot see it.</p>
          {account.role === "admin" && (
            <ActionButton action={restoreNote.bind(null, note.id)} className="btn-secondary">Restore note</ActionButton>
          )}
        </div>
      )}
      <article className="card p-5 sm:p-8">
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
          <TypeBadge type={note.type} />
          <Rating average={note.rating_avg ?? 0} count={note.rating_count} />
        </div>
        <h1 className="text-2xl font-semibold wrap-anywhere">{note.title}</h1>
        <Link href={`/courses/${courseSlug(note.course.code)}`} className="text-link">
          {note.course.code}: {note.course.title}
        </Link>
        {note.description && <p className="mt-4 whitespace-pre-line leading-relaxed wrap-anywhere">{note.description}</p>}
        {note.tags.length > 0 && (
          <ul aria-label="Tags" className="mt-4 flex flex-wrap gap-2">
            {note.tags.map((tag) => (
              <li key={tag}>
                <Link href={`/?q=${encodeURIComponent(tag)}`} className="block rounded bg-secondary px-2.5 py-1 text-sm hover:text-link">
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {/* Plain links, so that Next.js does not open the file in advance. */}
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`/notes/${note.id}/file`} className="btn-primary grow sm:grow-0">
            <Download aria-hidden className="size-5" /> Download
          </a>
          {canPreview(note.file_name) && (
            <a href={`/notes/${note.id}/file?preview`} target="_blank" rel="noreferrer" className="btn-secondary grow sm:grow-0">
              <Eye aria-hidden className="size-5" /> Preview
            </a>
          )}
        </div>

        <dl className="mt-6 grid gap-x-4 gap-y-2 border-t pt-6 text-sm sm:grid-cols-[8rem_1fr]">
          {details.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-muted">{term}</dt>
              <dd className="mb-2 wrap-anywhere sm:mb-0">{value}</dd>
            </div>
          ))}
        </dl>
      </article>

      <div className="card mt-4 p-5 sm:px-8">
        {mine ? (
          <ActionButton
            action={deleteNote.bind(null, note.id)} className="btn-danger"
            confirm="Delete this note, its file and its ratings? This cannot be undone."
          >
            Delete note
          </ActionButton>
        ) : (
          <div className="space-y-5">
            {!note.hidden_at && <RateNote noteId={note.id} mine={note.ratings[0]?.stars ?? 0} />}
            {!note.hidden_at && (
              <details>
                <summary className="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-foreground">
                  <Flag aria-hidden className="size-4" /> Report a problem
                </summary>
                <div className="mt-3">
                  <ActionForm action={reportNote.bind(null, note.id)} submit="Send report" hideWhenDone>
                    <div>
                      <label htmlFor="reason" className="label">What is wrong?</label>
                      <select id="reason" name="reason" className="field" required defaultValue="">
                        <option value="" disabled>Select a reason</option>
                        {Object.entries(REPORT_REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="details" className="label">Details (optional)</label>
                      <textarea id="details" name="details" className="field" rows={3} maxLength={1000} />
                    </div>
                  </ActionForm>
                </div>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
