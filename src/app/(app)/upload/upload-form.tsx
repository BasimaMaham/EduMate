"use client";

import { FileText, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { publishNote } from "@/app/actions";
import { ACCEPT, extensionOf, FILE_HELP, fileProblem, formatSize, mimeOf } from "@/lib/files";
import { NOTE_TYPES } from "@/lib/note-options";
import { createClient } from "@/lib/supabase/client";

type Props = {
  userId: string;
  courseId: string;
  terms: string[];
  departments: { name: string; courses: { id: number; label: string }[] }[];
};

export function UploadForm({ userId, courseId, terms, departments }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"idle" | "uploading" | "publishing">("idle");
  const [department, setDepartment] = useState(
    () => departments.find(({ courses }) => courses.some(({ id }) => String(id) === courseId))?.name ?? "",
  );
  const courses = departments.find(({ name }) => name === department)?.courses ?? [];
  const picker = useRef<HTMLInputElement>(null);

  function choose(chosen: File | undefined) {
    if (!chosen) return;
    const problem = fileProblem(chosen);
    setError(problem);
    setFile(problem ? null : chosen);
  }

  async function submit(form: HTMLFormElement) {
    if (!file) return setError("Choose a file to upload.");
    setError(null);
    setStep("uploading");
    const fields = Object.fromEntries(new FormData(form)) as Record<string, string>;
    // The file goes straight to storage, because hosts limit how much a server action can receive.
    const files = createClient().storage.from("notes");
    const path = `${userId}/${crypto.randomUUID()}.${extensionOf(file.name)}`;
    try {
      const { error: uploadError } = await files.upload(path, file, { contentType: mimeOf(file.name) });
      if (uploadError) {
        setError("The file could not be uploaded. Check your connection and try again.");
        return setStep("idle");
      }
      setStep("publishing");
      const result = await publishNote({ ...fields, file_path: path, file_name: file.name });
      if (result?.error) {
        setError(result.error);
        await files.remove([path]);
        setStep("idle");
      }
    } catch {
      setError("The connection was lost. Check your profile to see if the note was published, then try again.");
      setStep("idle");
    }
  }

  return (
    <form className="card space-y-5 p-5 sm:p-8" onSubmit={(event) => { event.preventDefault(); void submit(event.currentTarget); }}>
      <div>
        <span id="file-label" className="label">File</span>
        <button
          type="button" aria-labelledby="file-label file-choice" onClick={() => picker.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files[0]); }}
          className={`flex w-full flex-col items-center rounded-lg border-2 border-dashed bg-secondary/50 px-4 py-8 text-center hover:border-link ${dragging ? "border-link" : ""}`}
        >
          {file ? <FileText aria-hidden className="mb-3 size-10 text-link" /> : <Upload aria-hidden className="mb-3 size-10 text-muted" />}
          <span id="file-choice" className="wrap-anywhere">
            {file ? `${file.name} (${formatSize(file.size)})` : "Choose a file or drop it here"}
          </span>
          <span className="mt-1 text-sm text-muted">{FILE_HELP}</span>
        </button>
        <input
          ref={picker} type="file" accept={ACCEPT} hidden data-testid="file"
          onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }}
        />
      </div>

      <div>
        <label htmlFor="title" className="label">Title</label>
        <input id="title" name="title" className="field" required minLength={3} maxLength={120} placeholder="Chapter 5 summary" />
      </div>

      <div>
        <label htmlFor="department" className="label">Department</label>
        <select
          id="department" className="field" required value={department}
          onChange={(event) => setDepartment(event.target.value)}
        >
          <option value="" disabled>Select a department</option>
          {departments.map(({ name }) => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="course_id" className="label">Course</label>
        <select
          key={department} id="course_id" name="course_id" className="field" required disabled={!department}
          defaultValue={courses.some(({ id }) => String(id) === courseId) ? courseId : ""}
        >
          <option value="" disabled>{department ? "Select a course" : "Select a department first"}</option>
          {courses.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="type" className="label">Type</label>
          <select id="type" name="type" className="field" required defaultValue="">
            <option value="" disabled>Select a type</option>
            {Object.entries(NOTE_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="term" className="label">Term (optional)</label>
          <select id="term" name="term" className="field" defaultValue="">
            <option value="">Not sure</option>
            {terms.map((term) => <option key={term}>{term}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="instructor" className="label">Instructor (optional)</label>
        <input id="instructor" name="instructor" className="field" maxLength={80} />
      </div>
      <div>
        <label htmlFor="description" className="label">Description (optional)</label>
        <textarea id="description" name="description" className="field" rows={3} maxLength={1000} placeholder="What do these notes cover?" />
      </div>
      <div>
        <label htmlFor="tags" className="label">Tags (optional)</label>
        <input id="tags" name="tags" className="field" maxLength={260} placeholder="midterm, formulas" aria-describedby="tags-help" />
        <p id="tags-help" className="mt-1.5 text-sm text-muted">Separate tags with commas</p>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required className="mt-0.5 size-5 shrink-0 accent-primary" />
        <span>
          I may share this file. It is not a leaked exam or a copied textbook, and it does not show anyone&apos;s roll
          number or private details.
        </span>
      </label>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <button type="submit" disabled={step !== "idle"} className="btn-primary w-full">
        {step === "uploading" ? "Uploading the file…" : step === "publishing" ? "Publishing…" : "Share notes"}
      </button>
    </form>
  );
}
