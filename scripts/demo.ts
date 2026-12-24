// Fills the local database with made-up students and notes, so there is something to look at.
// It only ever talks to the local Supabase.
import { randomUUID } from "node:crypto";
import { adminClient, newMember, signIn, waitForCodeEmails } from "../tests/support/supabase.ts";

const pdf = (line: string) =>
  Buffer.from(
    `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n` +
      `3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F 5 0 R>>>>>>endobj\n` +
      `4 0 obj<</Length ${line.length + 44}>>stream\nBT /F 20 Tf 60 760 Td (${line.replace(/[()\\]/g, "")}) Tj ET\nendstream endobj\n` +
      `5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n`,
  );

const NOTES = [
  ["MATH 109", "Quadratic models, worked examples", "notes", "Fall 2026", "midterm, formulas", 0],
  ["MATH 109", "One-page formula sheet", "summary", "Fall 2026", "formulas, final", 1],
  ["CSCS 100", "Spreadsheets: lookup functions explained", "notes", "Fall 2026", "excel, lab", 2],
  ["CSCS 100", "Networks and the internet, week 6 slides", "slides", "Spring 2026", "networks", 0],
  ["UNIV 200", "How to spot weak arguments", "summary", "Fall 2026", "fallacies, ethics", 1],
  ["ENGL 108", "Essay outline that worked for me", "notes", "Spring 2026", "essay, structure", 2],
  ["PKST 101", "Timeline 1857 to 1947", "summary", "Fall 2026", "history, timeline", 0],
  ["URDU 101", "Grammar basics with examples", "notes", "Spring 2026", "grammar", 1],
] as const;

await waitForCodeEmails();
const students = [];
for (const name of ["Hira S.", "Omar K.", "Zainab R.", "Daniyal M."]) students.push(await newMember(name));

const published: string[] = [];
for (const [code, title, type, term, tags, owner] of NOTES) {
  const { client, id } = students[owner];
  const file_path = `${id}/${randomUUID()}.pdf`;
  const upload = await client.storage.from("notes").upload(file_path, pdf(title), { contentType: "application/pdf" });
  if (upload.error) throw upload.error;
  const course = await client.from("courses").select("id").eq("code", code).single();
  if (course.error) throw course.error;
  const note = await client.from("notes").insert({
    course_id: course.data.id, title, type, term, tags: tags.split(", "), file_path, file_name: `${title.replace(/[^\w ]/g, "")}.pdf`,
    description: "Made-up example note for trying out EduMate.",
  }).select("id").single();
  if (note.error) throw note.error;
  published.push(note.data.id);
  for (const [index, student] of students.entries()) {
    if (index === owner || (index + published.length) % 3 === 0) continue;
    await student.client.rpc("record_download", { note_id: note.data.id });
    await student.client.rpc("rate_note", { note_id: note.data.id, stars: 3 + ((index + published.length) % 3) });
  }
}
await students[3].client.from("reports").insert({
  note_id: published[3], reason: "wrong_course", details: "These look like slides for a different course.",
});

const admin = await signIn("admin.demo@formanite.fccollege.edu.pk");
await admin.client.rpc("create_profile", {
  display_name: "Demo Admin", major: "Computer Science", class_year: "Senior", accept_terms: true,
});
await adminClient().from("profiles").update({ role: "admin" }).eq("id", admin.id);
console.log("Added 8 notes. Sign in as admin.demo@formanite.fccollege.edu.pk to review a report.");
console.log("Every sign-in code arrives at http://127.0.0.1:54324");
