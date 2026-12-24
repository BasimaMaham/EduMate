import Link from "next/link";

export function LegalPage({ title, sections }: { title: string; sections: [heading: string, text: string][] }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <Link href="/" className="text-link text-sm">Back to EduMate</Link>
      <h1 className="mt-4 text-3xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted">Draft for the first version. Last changed 24 December 2026.</p>
      {sections.map(([heading, text]) => (
        <section key={heading} className="mt-6">
          <h2 className="text-lg font-semibold">{heading}</h2>
          <p className="mt-1 leading-relaxed">{text}</p>
        </section>
      ))}
    </main>
  );
}
