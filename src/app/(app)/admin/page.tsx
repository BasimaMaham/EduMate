import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveReports } from "@/app/actions";
import { ActionButton } from "@/components/form";
import { requireMember } from "@/lib/account";
import { REPORT_REASONS } from "@/lib/note-options";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/text";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  if ((await requireMember()).role !== "admin") notFound();
  const supabase = await createClient();
  const { data: reports, error } = await supabase
    .from("reports")
    .select("id, reason, details, created_at, reporter:profiles!reports_reporter_id_fkey(display_name), note:notes(id, title, course:courses(code), uploader:profiles!notes_uploader_id_fkey(display_name))")
    .eq("status", "open")
    .order("created_at")
    .limit(200);
  if (error) throw error;
  const byNote = [...Map.groupBy(reports, (report) => report.note.id).values()];

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">Reports</h1>
      <p className="mb-6 text-muted">
        {byNote.length === 0 ? "Nothing to review." : `${byNote.length} ${byNote.length === 1 ? "note" : "notes"} to review, oldest first`}
      </p>
      <ul className="space-y-4">
        {byNote.map((group) => {
          const { note } = group[0];
          return (
            <li key={note.id} className="card p-5">
              <h2 className="font-semibold wrap-anywhere">
                <Link href={`/notes/${note.id}`} className="text-link">{note.title}</Link>
              </h2>
              <p className="text-sm text-muted">{note.course.code}, shared by {note.uploader.display_name}</p>
              <ul className="my-4 space-y-3 border-l-2 pl-4">
                {group.map((report) => (
                  <li key={report.id}>
                    <p className="font-medium">{REPORT_REASONS[report.reason]}</p>
                    {report.details && <p className="whitespace-pre-line wrap-anywhere">{report.details}</p>}
                    <p className="text-sm text-muted">{report.reporter.display_name}, {timeAgo(report.created_at)}</p>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <ActionButton
                  action={resolveReports.bind(null, note.id, true)} className="btn-danger"
                  confirm="Hide this note from students? You can restore it from its page."
                >
                  Remove note
                </ActionButton>
                <ActionButton action={resolveReports.bind(null, note.id, false)} className="btn-secondary">Keep note</ActionButton>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
