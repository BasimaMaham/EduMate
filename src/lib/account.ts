import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** The signed-in student's account, or null before they finish the welcome form. */
export const getAccount = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data, error } = await supabase.rpc("my_account");
  if (error) throw error;
  return data[0] ?? null;
});

/** For pages that need a finished profile. The database refuses everyone else regardless. */
export async function requireMember() {
  const account = await getAccount();
  if (!account) redirect("/welcome");
  return account;
}
