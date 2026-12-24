import type { Metadata } from "next";
import { signOut, updateProfile } from "@/app/actions";
import { ActionForm } from "@/components/form";
import { EmptyNotes, NoteGrid, Pager } from "@/components/note-card";
import { ProfileFields } from "@/components/profile-fields";
import { requireMember } from "@/lib/account";
import { listNotes, PAGE_SIZE } from "@/lib/notes";
import { pageNumber } from "@/lib/text";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const account = await requireMember();
  const page = pageNumber((await searchParams).page);
  const { notes, total } = await listNotes({ uploaderId: account.id, page });
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Profile</h1>
      <div className="card mb-8 max-w-2xl p-5 sm:p-8">
        <ActionForm action={updateProfile} submit="Save changes"><ProfileFields values={account} /></ActionForm>
        <form action={signOut} className="mt-6 border-t pt-4 lg:hidden">
          <button type="submit" className="btn-secondary">Sign out</button>
        </form>
      </div>
      <h2 className="mb-4 text-lg font-semibold">Notes you shared</h2>
      {notes.length > 0 ? <NoteGrid notes={notes} /> : (
        <EmptyNotes title="You have not shared any notes" text="Your uploads will appear here." href="/upload" action="Upload notes" />
      )}
      <Pager page={page} total={total} pageSize={PAGE_SIZE} path="/profile" params={{}} />
    </>
  );
}
