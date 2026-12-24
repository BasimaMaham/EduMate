import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createProfile, signOut } from "@/app/actions";
import { AuthCard } from "@/components/brand";
import { ActionForm } from "@/components/form";
import { ProfileFields } from "@/components/profile-fields";
import { getAccount } from "@/lib/account";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function WelcomePage() {
  if (await getAccount()) redirect("/");
  return (
    <AuthCard title="Set up your profile" subtitle="This is what classmates will see">
      <ActionForm action={createProfile} submit="Start using EduMate">
        <ProfileFields />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="accept_terms" required className="mt-0.5 size-5 shrink-0 accent-primary" />
          <span>
            I am an FCCU student and I accept the <Link href="/terms" target="_blank" className="text-link">Terms</Link>{" "}
            and <Link href="/privacy" target="_blank" className="text-link">Privacy Policy</Link>.
          </span>
        </label>
      </ActionForm>
      <form action={signOut} className="mt-4">
        <button type="submit" className="text-link text-sm">Sign out</button>
      </form>
    </AuthCard>
  );
}
