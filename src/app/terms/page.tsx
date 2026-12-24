import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      sections={[
        ["Who can use EduMate", "EduMate is for current FCCU students. You need your own FCCU email, and you may not share your account."],
        ["What you can share", "Share notes, slides and summaries you made, or that you have permission to share. You keep the rights to your work, and you let other EduMate members download it for their own study."],
        ["What you cannot share", "Do not upload current or leaked exams, answers to graded work, scanned textbooks, other people's personal information, or anything offensive. Follow the FCCU student code of conduct and its academic integrity rules."],
        ["Reports and removal", "Any student can report a note. Admins review reports and may remove notes or suspend accounts that break these terms."],
        ["Accuracy", "Notes are written by students and may contain mistakes. Check them against your course material."],
        ["Independence", "EduMate is a student project. It is not an official Forman Christian College service."],
      ]}
    />
  );
}
