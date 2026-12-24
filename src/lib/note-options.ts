import type { Enums } from "@/lib/database.types";

export const NOTE_TYPES: Record<Enums<"note_type">, string> = {
  notes: "Notes",
  slides: "Slides",
  summary: "Summary",
  past_paper: "Past paper",
};

export const REPORT_REASONS: Record<Enums<"report_reason">, string> = {
  exam_leak: "Leaked exam or answers",
  copyright: "Copyrighted material",
  offensive: "Offensive or personal content",
  wrong_course: "Wrong course",
  poor_quality: "Unreadable or empty",
  other: "Something else",
};

export const SORTS = { newest: "Newest", rating: "Top rated", downloads: "Most downloaded" } as const;
export type Sort = keyof typeof SORTS;

export const CLASS_YEARS = ["Freshman", "Sophomore", "Junior", "Senior", "Graduate"] as const;

/** The current and recent terms, newest first. */
export function recentTerms(today = new Date()): string[] {
  const seasons = ["Spring", "Summer", "Fall"];
  let season = today.getMonth() < 5 ? 0 : today.getMonth() < 8 ? 1 : 2;
  let year = today.getFullYear();
  return Array.from({ length: 12 }, () => {
    const term = `${seasons[season]} ${year}`;
    if (--season < 0) [season, year] = [2, year - 1];
    return term;
  });
}

export const isKey = <T extends object>(options: T, value: unknown): value is keyof T =>
  typeof value === "string" && Object.hasOwn(options, value);
