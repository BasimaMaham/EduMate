import { describe, expect, it } from "vitest";
import { cleanFileName, contentMatchesName, fileProblem, formatSize } from "@/lib/files";
import { recentTerms } from "@/lib/note-options";
import { courseCode, courseSlug, pageNumber, parseTags, safeNext, searchWords, timeAgo } from "@/lib/text";

const bytes = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0));

describe("files", () => {
  it("accepts allowed types whatever the case, and explains refusals", () => {
    expect(fileProblem({ name: "Notes.PDF", size: 10 })).toBeNull();
    expect(fileProblem({ name: "a.exe", size: 10 })).toMatch(/not allowed/);
    expect(fileProblem({ name: "a.pdf.exe", size: 10 })).toMatch(/not allowed/);
    expect(fileProblem({ name: "pdf", size: 10 })).toMatch(/not allowed/);
    expect(fileProblem({ name: "a.pdf", size: 0 })).toMatch(/empty/);
    expect(fileProblem({ name: "a.pdf", size: 51 * 1024 * 1024 })).toMatch(/larger/);
  });
  it("compares the content with the name", () => {
    expect(contentMatchesName("a.pdf", bytes("%PDF-1.7"))).toBe(true);
    expect(contentMatchesName("a.pdf", bytes("MZ"))).toBe(false);
    expect(contentMatchesName("a.docx", bytes("PK\x03\x04rest"))).toBe(true);
    expect(contentMatchesName("a.jpg", bytes("\x89PNG\r\n"))).toBe(false);
  });
  it("cleans file names", () => {
    expect(cleanFileName("../../week/1\n.PDF")).toBe(".. .. week 1.pdf");
    expect(cleanFileName(`${"x".repeat(300)}.pdf`)).toHaveLength(154);
    expect(cleanFileName(".pdf")).toBe("note.pdf");
  });
  it("formats sizes", () => expect([formatSize(1), formatSize(2.5 * 1024 * 1024)]).toEqual(["1 KB", "2.5 MB"]));
});

describe("text", () => {
  it("escapes search wildcards", () => expect(searchWords(" 100% C_S ")).toEqual(["100\\%", "c\\_s"]));
  it("only follows links inside the site", () => {
    expect(safeNext("/notes/1?a=b")).toBe("/notes/1?a=b");
    for (const next of ["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", undefined]) {
      expect(safeNext(next), next).toBe("/");
    }
  });
  it("parses tags", () => expect(parseTags("Midterm, #formulas,, midterm ")).toEqual(["midterm", "formulas"]));
  it("turns course codes into links and back", () => expect(courseCode(courseSlug("CSCS 100"))).toBe("CSCS 100"));
  it("ignores bad page numbers", () => expect(["2", "0", "-1", "x", "1.5"].map(pageNumber)).toEqual([2, 1, 1, 1, 1]));
  it("describes dates", () => {
    const now = Date.parse("2026-12-24T12:00:00Z");
    expect(timeAgo("2026-12-24T01:00:00Z", now)).toBe("Today");
    expect(timeAgo("2026-12-21T01:00:00Z", now)).toBe("3 days ago");
    expect(timeAgo("2026-11-01T01:00:00Z", now)).toBe("1 Nov 2026");
  });
  it("lists terms newest first", () => {
    expect(recentTerms(new Date(2026, 11, 24)).slice(0, 4)).toEqual(["Fall 2026", "Summer 2026", "Spring 2026", "Fall 2025"]);
  });
});
