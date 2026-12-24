import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import {
  adminClient, anonClient, newEmail, newMember, PDF, publishNote, readCode, signIn, uploadFile,
} from "../support/supabase";

type Member = Awaited<ReturnType<typeof newMember>>;

let ayesha: Member;
let bilal: Member;
let moderator: Member;

beforeAll(async () => {
  [ayesha, bilal, moderator] = await Promise.all([newMember("Ayesha"), newMember("Bilal"), newMember("Moderator")]);
  const { error } = await adminClient().from("profiles").update({ role: "admin" }).eq("id", moderator.id);
  if (error) throw error;
});

const noteRow = async (id: string) =>
  (await adminClient().from("notes").select("*").eq("id", id).single()).data!;

describe("accounts", () => {
  it.each([
    "someone@gmail.com",
    "someone@fccollege.edu.pk",
    "someone@formanite.fccollege.edu.pk.evil.com",
    "someone@evilformanite.fccollege.edu.pk",
  ])("refuses %s", async (email) => {
    const { error } = await anonClient().auth.signInWithOtp({ email });
    expect(error).not.toBeNull();
    const { data } = await adminClient().auth.admin.listUsers({ perPage: 1000 });
    expect(data.users.some((user) => user.email === email)).toBe(false);
  });

  it("accepts the FCCU domain in capitals", async () => {
    const { error } = await anonClient().auth.signInWithOtp({ email: newEmail().toUpperCase() });
    expect(error).toBeNull();
  });

  it("does not sign anyone in without the emailed code", async () => {
    const email = newEmail();
    const { data } = await anonClient().auth.signUp({ email, password: "attacker-password" });
    expect(data.session).toBeNull();
    // The real owner then signs in. The attacker's password must still not work.
    const owner = anonClient();
    const verified = await owner.auth.verifyOtp({ email, token: await readCode(email), type: "email" });
    expect(verified.data.session).not.toBeNull();
    const attacker = await anonClient().auth.signInWithPassword({ email, password: "attacker-password" });
    expect(attacker.data.session).toBeNull();
  });

  it("refuses a wrong code", async () => {
    const email = newEmail();
    await anonClient().auth.signInWithOtp({ email });
    const code = await readCode(email);
    const wrong = code === "000000" ? "111111" : "000000";
    const { data } = await anonClient().auth.verifyOtp({ email, token: wrong, type: "email" });
    expect(data.session).toBeNull();
  });

  it("cannot move an account to an outside email", async () => {
    const user = await signIn();
    await user.client.auth.updateUser({ email: "outside@gmail.com" });
    const { data } = await adminClient().auth.admin.getUserById(user.id);
    expect(data.user?.email).toBe(user.email);
    const forced = await adminClient().auth.admin.updateUserById(user.id, { email: "outside@gmail.com" });
    expect(forced.error).not.toBeNull();
  });

  it("requires the terms, and a name that is not a roll number or email", async () => {
    const { client } = await signIn();
    const profile = { major: "Physics", class_year: "Senior" };
    const noTerms = await client.rpc("create_profile", { ...profile, display_name: "Sana", accept_terms: false });
    const rollNumber = await client.rpc("create_profile", { ...profile, display_name: "261039078", accept_terms: true });
    const email = await client.rpc("create_profile", { ...profile, display_name: "sana@x", accept_terms: true });
    expect([noTerms.error, rollNumber.error, email.error].every(Boolean)).toBe(true);
  });
});

describe("who can read", () => {
  it("shows nothing to visitors or to accounts without a profile", async () => {
    const note = await publishNote(ayesha);
    const visitor = anonClient();
    const unfinished = (await signIn()).client;
    for (const client of [visitor, unfinished]) {
      for (const table of ["notes", "courses", "departments", "profiles", "ratings", "reports"] as const) {
        const { data } = await client.from(table).select("*").limit(1);
        expect(data ?? [], table).toEqual([]);
      }
      expect((await client.storage.from("notes").createSignedUrl(note.file_path, 60)).data).toBeNull();
    }
  });

  it("never exposes emails or suspension dates", async () => {
    const { error } = await bilal.client.from("profiles").select("suspended_at");
    expect(error).not.toBeNull();
    const { data } = await bilal.client
      .from("profiles").select("id, display_name, major, class_year, role, created_at").eq("id", ayesha.id).single();
    expect(JSON.stringify(data)).not.toContain(ayesha.email);
  });

  it("locks out a suspended student", async () => {
    const student = await newMember();
    await adminClient().from("profiles").update({ suspended_at: new Date().toISOString() }).eq("id", student.id);
    expect((await student.client.from("courses").select("id")).data).toEqual([]);
    expect((await uploadFile(student)).error).not.toBeNull();
    expect((await student.client.rpc("my_account")).data?.[0].suspended).toBe(true);
  });
});

describe("profiles", () => {
  it("cannot make yourself an admin or edit someone else", async () => {
    const promote = await bilal.client.from("profiles").update({ role: "admin" }).eq("id", bilal.id);
    expect(promote.error?.code).toBe("42501");
    await bilal.client.from("profiles").update({ display_name: "Hacked" }).eq("id", ayesha.id);
    const { data } = await adminClient().from("profiles").select("display_name").eq("id", ayesha.id).single();
    expect(data?.display_name).toBe("Ayesha");
  });
});

describe("notes", () => {
  it("publishes an uploaded file and lets a classmate download it", async () => {
    const note = await publishNote(ayesha, "Spreadsheets summary");
    expect(note.file_size).toBe(PDF.length);
    expect(note.search_text).toContain("cscs100");
    const { data } = await bilal.client.storage.from("notes").createSignedUrl(note.file_path, 60);
    const file = await fetch(data!.signedUrl);
    expect(Buffer.from(await file.arrayBuffer()).equals(PDF)).toBe(true);
  });

  it("refuses notes without a file, with someone else's file, or with a mismatched name", async () => {
    const course = (await bilal.client.from("courses").select("id").limit(1).single()).data!;
    const base = { course_id: course.id, title: "Fake", type: "notes" as const, file_name: "a.pdf" };
    const missing = await bilal.client.from("notes").insert({ ...base, file_path: `${bilal.id}/${randomUUID()}.pdf` });
    expect(missing.error).not.toBeNull();
    const { path: hers } = await uploadFile(ayesha);
    expect((await bilal.client.from("notes").insert({ ...base, file_path: hers })).error).not.toBeNull();
    const { path: his } = await uploadFile(bilal);
    const renamed = await bilal.client.from("notes").insert({ ...base, file_path: his, file_name: "virus.docx" });
    expect(renamed.error).not.toBeNull();
    const exe = await bilal.client.from("notes").insert({ ...base, file_path: his, file_name: "virus.exe" });
    expect(exe.error).not.toBeNull();
  });

  it("cannot set counters or the uploader by hand", async () => {
    const { path } = await uploadFile(bilal);
    const course = (await bilal.client.from("courses").select("id").limit(1).single()).data!;
    const base = { course_id: course.id, title: "Cheat", type: "notes" as const, file_name: "a.pdf", file_path: path };
    expect((await bilal.client.from("notes").insert({ ...base, download_count: 999 })).error?.code).toBe("42501");
    expect((await bilal.client.from("notes").insert({ ...base, uploader_id: ayesha.id })).error?.code).toBe("42501");
  });

  it("only the uploader can delete a note", async () => {
    const note = await publishNote(ayesha);
    await bilal.client.from("notes").delete().eq("id", note.id);
    expect((await noteRow(note.id)).id).toBe(note.id);
    await ayesha.client.from("notes").delete().eq("id", note.id);
    expect(await noteRow(note.id)).toBeNull();
  });
});

describe("files", () => {
  it("refuses other folders, executables and unknown types", async () => {
    expect((await uploadFile(bilal, `${ayesha.id}/${randomUUID()}.pdf`)).error).not.toBeNull();
    expect((await uploadFile(bilal, `${bilal.id}/${randomUUID()}.exe`)).error).not.toBeNull();
    const exe = await bilal.client.storage
      .from("notes").upload(`${bilal.id}/${randomUUID()}.pdf`, Buffer.from("MZ"), { contentType: "application/x-msdownload" });
    expect(exe.error).not.toBeNull();
  });

  it("cannot swap or delete a published file", async () => {
    const note = await publishNote(bilal);
    const swap = await bilal.client.storage
      .from("notes").upload(note.file_path, Buffer.from("%PDF-evil"), { contentType: "application/pdf", upsert: true });
    expect(swap.error).not.toBeNull();
    await bilal.client.storage.from("notes").remove([note.file_path]);
    const { data } = await ayesha.client.storage.from("notes").download(note.file_path);
    expect(Buffer.from(await data!.arrayBuffer()).equals(PDF)).toBe(true);
  });

  it("caps files that were uploaded but never published", async () => {
    const student = await newMember();
    for (let i = 0; i < 10; i++) expect((await uploadFile(student)).error).toBeNull();
    expect((await uploadFile(student)).error).not.toBeNull();
  });
});

describe("ratings and downloads", () => {
  it("counts one rating per student and keeps the average right", async () => {
    const note = await publishNote(ayesha);
    await bilal.client.rpc("rate_note", { note_id: note.id, stars: 2 });
    await moderator.client.rpc("rate_note", { note_id: note.id, stars: 5 });
    await bilal.client.rpc("rate_note", { note_id: note.id, stars: 4 });
    const row = await noteRow(note.id);
    expect([row.rating_count, Number(row.rating_avg)]).toEqual([2, 4.5]);
  });

  it("refuses rating your own note or out of range stars", async () => {
    const note = await publishNote(ayesha);
    expect((await ayesha.client.rpc("rate_note", { note_id: note.id, stars: 5 })).error).not.toBeNull();
    expect((await bilal.client.rpc("rate_note", { note_id: note.id, stars: 6 })).error).not.toBeNull();
    const direct = await bilal.client.from("ratings").insert({ note_id: note.id, user_id: bilal.id, stars: 5 });
    expect(direct.error?.code).toBe("42501");
  });

  it("counts each student's download once and ignores the uploader", async () => {
    const note = await publishNote(ayesha);
    for (const user of [ayesha, bilal, bilal]) await user.client.rpc("record_download", { note_id: note.id });
    expect((await noteRow(note.id)).download_count).toBe(1);
  });
});

describe("reports", () => {
  it("goes to admins, who can remove and restore the note", async () => {
    const note = await publishNote(ayesha);
    const report = { note_id: note.id, reason: "exam_leak" as const };
    expect((await bilal.client.from("reports").insert(report)).error).toBeNull();
    expect((await bilal.client.from("reports").insert(report)).error?.code).toBe("23505");
    expect((await ayesha.client.from("reports").insert(report)).error).not.toBeNull();
    // The uploader must not learn who reported them.
    expect((await ayesha.client.from("reports").select("id").eq("note_id", note.id)).data).toEqual([]);

    const denied = await bilal.client.rpc("resolve_reports", { note_id: note.id, remove_note: true });
    expect(denied.error?.code).toBe("42501");
    const removed = await moderator.client.rpc("resolve_reports", { note_id: note.id, remove_note: true });
    expect(removed.error).toBeNull();

    expect((await bilal.client.from("notes").select("id").eq("id", note.id)).data).toEqual([]);
    expect((await bilal.client.storage.from("notes").createSignedUrl(note.file_path, 60)).data).toBeNull();
    expect((await ayesha.client.from("notes").select("id").eq("id", note.id)).data).toHaveLength(1);

    expect((await bilal.client.rpc("restore_note", { note_id: note.id })).error?.code).toBe("42501");
    await moderator.client.rpc("restore_note", { note_id: note.id });
    expect((await bilal.client.from("notes").select("id").eq("id", note.id)).data).toHaveLength(1);
  });
});
