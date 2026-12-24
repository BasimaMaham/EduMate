import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      sections={[
        ["What we keep", "Your FCCU email, the display name, major and year you enter, the notes and files you upload, your ratings and reports, and which notes you downloaded."],
        ["What other students see", "Your display name, major, year and the notes you share. They never see your email or roll number. Files may contain your name if you wrote it inside them, so check before you upload."],
        ["What admins see", "Admins see reports, including who sent them. The student whose note was reported is not told who reported it."],
        ["Why we keep it", "To sign you in, show notes, count downloads fairly and keep EduMate safe. We do not sell your data or show ads."],
        ["Cookies", "We use cookies only to keep you signed in and to remember light or dark mode."],
        ["Deleting your data", "You can delete a note at any time, which also deletes its file. To delete your whole account, ask an EduMate admin."],
      ]}
    />
  );
}
