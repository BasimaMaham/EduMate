import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">We could not find that page</h1>
      <p className="mt-2 text-muted">It may have been deleted, or removed after a report.</p>
      <Link href="/" className="btn-primary mt-6">Back to notes</Link>
    </main>
  );
}
