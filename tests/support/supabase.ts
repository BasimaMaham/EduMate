import { execFileSync } from "node:child_process";
import { randomInt, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/database.types";

export type Client = SupabaseClient<Database>;

type Status = { API_URL: string; PUBLISHABLE_KEY: string; SECRET_KEY: string; MAILPIT_URL: string };

let cached: Status | undefined;

/** Addresses and keys of the local Supabase. Tests never run against a hosted one. */
export function localSupabase(): Status {
  if (!cached) {
    const out = execFileSync("npx", ["supabase", "status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    cached = JSON.parse(out.slice(out.indexOf("{"))) as Status;
    if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(cached.API_URL)) {
      throw new Error("Tests must run against a local Supabase");
    }
  }
  return cached;
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export const anonClient = (): Client =>
  createClient<Database>(localSupabase().API_URL, localSupabase().PUBLISHABLE_KEY, options);

/** Bypasses every access rule. Only for arranging test data. */
export const adminClient = (): Client =>
  createClient<Database>(localSupabase().API_URL, localSupabase().SECRET_KEY, options);

export const newEmail = () => `26${randomInt(1_000_000, 9_999_999)}@formanite.fccollege.edu.pk`;

/** Reads the sign-in code from the local mail catcher, as a student would from their inbox. */
export async function readCode(email: string): Promise<string> {
  const base = localSupabase().MAILPIT_URL;
  for (let attempt = 0; attempt < 40; attempt++) {
    const found = await fetch(`${base}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages } = (await found.json()) as { messages: { ID: string }[] };
    if (messages[0]) {
      const message = await fetch(`${base}/api/v1/message/${messages[0].ID}`);
      const code = /\b\d{6}\b/.exec(((await message.json()) as { Text: string }).Text)?.[0];
      if (code) return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`No sign-in code arrived for ${email}`);
}

/**
 * For its first ten seconds or so, a freshly started local Supabase sends its own default emails,
 * which have no code. Waits until ours are in use.
 */
export async function waitForCodeEmails() {
  for (let attempt = 0; attempt < 15; attempt++) {
    const email = newEmail();
    const { error } = await anonClient().auth.signInWithOtp({ email });
    if (error) throw error;
    const found = await fetch(`${localSupabase().MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages } = (await found.json()) as { messages: { Subject: string }[] };
    if (messages[0]?.Subject === "Your EduMate sign-in code") return;
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }
  throw new Error("Supabase is not using the email in supabase/templates/code.html");
}

export async function signIn(email = newEmail()) {
  const client = anonClient();
  const sent = await client.auth.signInWithOtp({ email });
  if (sent.error) throw sent.error;
  const { data, error } = await client.auth.verifyOtp({ email, token: await readCode(email), type: "email" });
  if (error) throw error;
  return { client, email, id: data.user!.id };
}

export async function newMember(displayName = "Test Student") {
  const user = await signIn();
  const { error } = await user.client.rpc("create_profile", {
    display_name: displayName,
    major: "Computer Science",
    class_year: "Junior",
    accept_terms: true,
  });
  if (error) throw error;
  return user;
}

export const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

export async function uploadFile(user: { client: Client; id: string }, path = `${user.id}/${randomUUID()}.pdf`) {
  const { error } = await user.client.storage.from("notes").upload(path, PDF, { contentType: "application/pdf" });
  return { path, error };
}

export async function publishNote(user: { client: Client; id: string }, title = "Week 1 notes") {
  const { path, error: uploadError } = await uploadFile(user);
  if (uploadError) throw uploadError;
  const course = await user.client.from("courses").select("id").eq("code", "CSCS 100").single();
  const { data, error } = await user.client
    .from("notes")
    .insert({ course_id: course.data!.id, title, type: "notes", file_path: path, file_name: "week-1.pdf" })
    .select("id, file_path, file_size, search_text")
    .single();
  if (error) throw error;
  return data;
}
