"use client";

import { BookOpen, Flag, Library, LogOut, Moon, Sun, Upload, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { setTheme, signOut } from "@/app/actions";
import { Logo } from "@/components/brand";

const LINKS = [
  { href: "/", label: "Notes", icon: Library },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/upload", label: "Upload", icon: Upload },
  { href: "/profile", label: "Profile", icon: User },
];

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  void setTheme(dark ? "dark" : "light");
}

const ThemeButton = ({ className }: { className: string }) => (
  <button type="button" onClick={toggleTheme} className={className} aria-label="Switch between light and dark mode">
    <Moon aria-hidden className="size-5 dark:hidden" />
    <Sun aria-hidden className="hidden size-5 dark:block" />
    <span className="hidden text-sm lg:inline dark:lg:hidden">Dark mode</span>
    <span className="hidden text-sm dark:lg:inline">Light mode</span>
  </button>
);

export function Navigation({ name, admin }: { name: string; admin: boolean }) {
  const pathname = usePathname();
  const links = admin ? [...LINKS, { href: "/admin", label: "Reports", icon: Flag }] : LINKS;
  const isCurrent = (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/notes") : pathname.startsWith(href);
  const row = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 transition-colors";

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-60 flex-col border-r bg-card lg:flex">
        <Link href="/" className="flex items-center gap-3 border-b p-4">
          <Logo />
          <span>
            <span className="block font-semibold">EduMate</span>
            <span className="block text-xs text-muted">FCCU community</span>
          </span>
        </Link>
        <nav aria-label="Main" className="flex-1 space-y-1 p-3">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined}
              className={`${row} text-sm ${isCurrent(href) ? "bg-primary/10 font-medium text-link" : "text-muted hover:bg-secondary hover:text-foreground"}`}
            >
              <Icon aria-hidden className="size-5" /> {label}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t p-3">
          <p className="truncate px-3 py-1 text-sm font-medium">{name}</p>
          <ThemeButton className={`${row} text-muted hover:bg-secondary`} />
          <form action={signOut}>
            <button type="submit" className={`${row} text-sm text-muted hover:bg-secondary`}>
              <LogOut aria-hidden className="size-5" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-card px-4 py-2 lg:hidden">
        <Link href="/" className="flex items-center gap-3 font-semibold"><Logo /> EduMate</Link>
        <ThemeButton className="flex size-11 items-center justify-center rounded-lg text-muted" />
      </header>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${isCurrent(href) ? "font-medium text-link" : "text-muted"}`}
          >
            <Icon aria-hidden className="size-6" /> {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
