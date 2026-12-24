"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { cleanFileName, contentMatchesName, extensionOf } from "@/lib/files";
import { CLASS_YEARS, NOTE_TYPES, REPORT_REASONS } from "@/lib/note-options";
import { createClient } from "@/lib/supabase/server";
import { parseTags } from "@/lib/text";

export type FormState = { error?: string; done?: string };

const TRY_AGAIN = "That did not work. Check your connection and try again.";
const keys = <T extends object>(options: T) => Object.keys(options) as [keyof T & string, ...(keyof T & string)[]];
const firstProblem = (error: z.ZodError) => error.issues[0].message;

const profileSchema = z.object({
  display_name: z.string().trim()
    .min(2, "Enter a display name.").max(50, "Use a display name of up to 50 characters.")
    .regex(/^(?!.*(@|\d{4}))/, "Use a name, not your roll number or email."),
  major: z.string().trim().min(2, "Enter your major.").max(80, "Use a shorter major."),
  class_year: z.enum(CLASS_YEARS, "Select your year."),
});

export async function createProfile(_: FormState, form: FormData): Promise<FormState> {
  const profile = profileSchema.safeParse(Object.fromEntries(form));
  if (!profile.success) return { error: firstProblem(profile.error) };
  if (form.get("accept_terms") !== "on") return { error: "Accept the terms and privacy policy to continue." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_profile", { ...profile.data, accept_terms: true });
  // 23505 means the profile already exists, for example after a double click.
  if (error && error.code !== "23505") return { error: TRY_AGAIN };
  redirect("/");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const profile = profileSchema.safeParse(Object.fromEntries(form));
  if (!profile.success) return { error: firstProblem(profile.error) };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data, error } = await supabase.from("profiles").update(profile.data).eq("id", auth.user.id).select("id");
  if (error || data.length === 0) return { error: TRY_AGAIN };
  revalidatePath("/", "layout");
  return { done: "Saved." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function setTheme(theme: "light" | "dark") {
  (await cookies()).set("theme", theme === "dark" ? "dark" : "light", {
    maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/",
  });
}

const noteSchema = z.object({
  title: z.string().trim().min(3, "Give the note a title of at least 3 characters.").max(120, "Use a shorter title."),
  course_id: z.coerce.number("Select a course.").int().positive("Select a course."),
  type: z.enum(keys(NOTE_TYPES), "Select what kind of note this is."),
  term: z.string().regex(/^$|^(Spring|Summer|Fall|Winter) 20\d\d$/, "Select a term from the list."),
  instructor: z.string().trim().max(80, "Use a shorter instructor name."),
  description: z.string().trim().max(1000, "Use a description of up to 1,000 characters."),
  tags: z.string().transform(parseTags)
    .refine((tags) => tags.length <= 8, "Use up to 8 tags.")
    .refine((tags) => tags.join("").length <= 240, "Use shorter tags."),
  file_path: z.string(),
  file_name: z.string().transform(cleanFileName),
});

/** The first bytes of a stored file, without downloading the rest. */
async function readStart(url: string): Promise<Uint8Array | null> {
  const request = new AbortController();
  const timeout = setTimeout(() => request.abort(), 10_000);
  try {
    const response = await fetch(url, { headers: { Range: "bytes=0-1023" }, cache: "no-store", signal: request.signal });
    const chunk = response.ok ? await response.body?.getReader().read() : undefined;
    return chunk?.value ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    // Aborting, not cancelling the reader: Next.js copies the stream, and cancelling one copy waits forever.
    request.abort();
  }
}

/** Publishes a file that the browser has already put in storage. */
export async function publishNote(input: Record<string, string>): Promise<FormState> {
  const note = noteSchema.safeParse(input);
  if (!note.success) return { error: firstProblem(note.error) };
  const supabase = await createClient();

  const { data: link } = await supabase.storage.from("notes").createSignedUrl(note.data.file_path, 60);
  if (!link) return { error: "The upload did not finish. Try again." };
  const start = await readStart(link.signedUrl);
  if (!start) return { error: TRY_AGAIN };
  if (!contentMatchesName(note.data.file_name, start)) {
    return { error: `This does not look like a real ${extensionOf(note.data.file_name).toUpperCase()} file.` };
  }

  const { data, error } = await supabase.from("notes").insert(note.data).select("id").single();
  if (error?.code === "53400") return { error: "You have reached today's limit of 30 uploads. Try again tomorrow." };
  if (error) return { error: TRY_AGAIN };
  revalidatePath("/", "layout");
  redirect(`/notes/${data.id}?shared=1`);
}

export async function deleteNote(noteId: string): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("notes").delete().eq("id", noteId).select("file_path");
  if (error || data.length === 0) return { error: TRY_AGAIN };
  // Storage only allows deleting a file once no note points to it.
  await supabase.storage.from("notes").remove(data.map((note) => note.file_path));
  revalidatePath("/", "layout");
  redirect("/profile");
}

export async function rateNote(noteId: string, stars: number): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("rate_note", { note_id: noteId, stars });
  if (error) return { error: "Your rating was not saved. Try again." };
  revalidatePath(`/notes/${noteId}`);
  return { done: "Rating saved." };
}

export async function reportNote(noteId: string, _: FormState, form: FormData): Promise<FormState> {
  const report = z.object({
    reason: z.enum(keys(REPORT_REASONS), "Select a reason."),
    details: z.string().trim().max(1000, "Use up to 1,000 characters."),
  }).safeParse(Object.fromEntries(form));
  if (!report.success) return { error: firstProblem(report.error) };
  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert({ note_id: noteId, ...report.data });
  if (error && error.code !== "23505") return { error: TRY_AGAIN };
  return { done: "Thank you. An admin will review this note." };
}

export async function resolveReports(noteId: string, removeNote: boolean): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("resolve_reports", { note_id: noteId, remove_note: removeNote });
  if (error) return { error: TRY_AGAIN };
  revalidatePath("/", "layout");
  return {};
}

export async function restoreNote(noteId: string): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("restore_note", { note_id: noteId });
  if (error) return { error: TRY_AGAIN };
  revalidatePath("/", "layout");
  return {};
}
