import { GraduationCap } from "lucide-react";

export const Logo = ({ large = false }: { large?: boolean }) => (
  <span
    className={`flex shrink-0 items-center justify-center bg-primary-strong text-white ${large ? "size-16 rounded-xl" : "size-10 rounded-lg"}`}
  >
    <GraduationCap aria-hidden className={large ? "size-10" : "size-6"} />
  </span>
);

export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-secondary p-4 dark:bg-background">
      <div className="card w-full max-w-md p-6 shadow-lg sm:p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo large />
          <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-muted">{subtitle}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
