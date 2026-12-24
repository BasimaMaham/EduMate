import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/text";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const destination = safeNext(typeof next === "string" ? next : undefined);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) redirect(destination);

  const { data: domains, error } = await supabase.rpc("signup_email_domains");
  if (error) throw error;
  return (
    <AuthCard title="Welcome to EduMate" subtitle="Study notes, shared by FCCU students">
      <LoginForm domains={domains} next={destination} />
    </AuthCard>
  );
}
