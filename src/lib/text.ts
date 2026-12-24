/** Splits a search into words that are safe inside an ILIKE pattern. */
export const searchWords = (query: string): string[] =>
  query.toLowerCase().trim().split(/\s+/).filter(Boolean).slice(0, 8).map((word) => word.replace(/[\\%_]/g, "\\$&"));

/** Only follows links inside this site after signing in. */
export function safeNext(next: string | undefined): string {
  if (!next?.startsWith("/")) return "/";
  const url = new URL(next, "http://edumate.invalid");
  return url.host === "edumate.invalid" ? url.pathname + url.search : "/";
}

export const parseTags = (text: string): string[] => [
  ...new Set(text.split(",").map((tag) => tag.trim().replace(/^#/, "").toLowerCase()).filter(Boolean)),
];

export const courseSlug = (code: string) => code.toLowerCase().replace(" ", "-");
export const courseCode = (slug: string) => slug.toUpperCase().replace("-", " ");

export function timeAgo(iso: string, now = Date.now()): string {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi",
  });
}

export function pageNumber(value: unknown): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

/** Whether every word of the search appears somewhere in the text. */
export const matchesWords = (query: string, text: string): boolean =>
  query.toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));
