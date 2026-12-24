import { signOut } from "@/app/actions";
import { AuthCard } from "@/components/brand";
import { Navigation } from "@/components/navigation";
import { requireMember } from "@/lib/account";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const account = await requireMember();
  if (account.suspended) {
    return (
      <AuthCard title="Your account is suspended" subtitle="Contact an EduMate admin if you think this is a mistake.">
        <form action={signOut}><button type="submit" className="btn-secondary w-full">Sign out</button></form>
      </AuthCard>
    );
  }
  return (
    <>
      <Navigation name={account.display_name} admin={account.role === "admin"} />
      <main className="px-4 pb-28 pt-6 sm:px-6 lg:ml-60 lg:px-8 lg:pb-12 lg:pt-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </>
  );
}
