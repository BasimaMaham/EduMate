import { Download, Star } from "lucide-react";
import Link from "next/link";
import type { Enums } from "@/lib/database.types";
import { formatSize } from "@/lib/files";
import { NOTE_TYPES } from "@/lib/note-options";
import type { NoteCardData } from "@/lib/notes";
import { timeAgo } from "@/lib/text";

const COLORS: Record<Enums<"note_type">, string> = {
  notes: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  slides: "bg-purple-500/10 text-purple-700 dark:text-purple-300",
  summary: "bg-green-500/10 text-green-800 dark:text-green-300",
  past_paper: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
};

export const TypeBadge = ({ type }: { type: Enums<"note_type"> }) => (
  <span className={`rounded-full px-3 py-1 text-sm font-medium ${COLORS[type]}`}>{NOTE_TYPES[type]}</span>
);

export const Rating = ({ average, count }: { average: number; count: number }) => (
  <span className="inline-flex items-center gap-1">
    <Star aria-hidden className={`size-4 ${count ? "fill-amber-500 text-amber-500" : ""}`} />
    {count ? `${average.toFixed(1)} (${count})` : "No ratings yet"}
  </span>
);

function NoteCard({ note }: { note: NoteCardData }) {
  return (
    <li className="card relative flex flex-col p-5 transition-shadow hover:shadow-lg">
      <div className="mb-3 flex items-center justify-between gap-2">
        <TypeBadge type={note.type} />
        {note.hidden_at
          ? <span className="text-sm font-medium text-danger">Removed by an admin</span>
          : <span className="text-sm text-muted">{note.course.code}</span>}
      </div>
      <h3 className="font-semibold wrap-anywhere">
        <Link href={`/notes/${note.id}`} className="after:absolute after:inset-0 after:rounded-xl">{note.title}</Link>
      </h3>
      <p className="mt-1 text-sm text-muted">{note.course.title}{note.term && `, ${note.term}`}</p>
      {note.tags.length > 0 && (
        <ul aria-label="Tags" className="mt-3 flex flex-wrap gap-1.5">
          {note.tags.slice(0, 4).map((tag) => (
            <li key={tag} className="max-w-full truncate rounded bg-secondary px-2 py-0.5 text-xs text-muted">{tag}</li>
          ))}
        </ul>
      )}
      <div className="mt-auto pt-4">
        <p className="truncate border-t pt-3 text-sm">
          {note.uploader.display_name} <span className="text-muted">· {timeAgo(note.created_at)}</span>
        </p>
        <p className="mt-2 flex items-center justify-between text-sm text-muted">
          <Rating average={note.rating_avg ?? 0} count={note.rating_count} />
          <span className="inline-flex items-center gap-1">
            <Download aria-hidden className="size-4" />
            <span className="sr-only">Downloads:</span> {note.download_count}
          </span>
          <span>{formatSize(note.file_size)}</span>
        </p>
      </div>
    </li>
  );
}

export const NoteGrid = ({ notes }: { notes: NoteCardData[] }) => (
  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {notes.map((note) => <NoteCard key={note.id} note={note} />)}
  </ul>
);

export const EmptyNotes = ({ title, text, href, action }: { title: string; text: string; href: string; action: string }) => (
  <div className="card px-6 py-16 text-center">
    <h2 className="text-lg font-semibold">{title}</h2>
    <p className="mt-1 text-muted">{text}</p>
    <Link href={href} className="btn-primary mt-5">{action}</Link>
  </div>
);

/** Previous and next links that keep the current filters. */
export function Pager({ page, total, pageSize, path, params }: {
  page: number; total: number; pageSize: number; path: string; params: Record<string, string>;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const to = (target: number) => `${path}?${new URLSearchParams({ ...params, page: String(target) })}`;
  return (
    <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
      {page > 1 && <Link href={to(page - 1)} className="btn-secondary">Previous</Link>}
      <span className="text-sm text-muted">Page {page} of {pages}</span>
      {page < pages && <Link href={to(page + 1)} className="btn-secondary">Next</Link>}
    </nav>
  );
}
