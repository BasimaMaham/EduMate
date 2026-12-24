export const MAX_FILE_SIZE = 50 * 1024 * 1024;

const TYPES: Record<string, { mime: string; signature: string }> = {
  pdf: { mime: "application/pdf", signature: "%PDF-" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", signature: "PK\x03\x04" },
  pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", signature: "PK\x03\x04" },
  jpg: { mime: "image/jpeg", signature: "\xff\xd8\xff" },
  jpeg: { mime: "image/jpeg", signature: "\xff\xd8\xff" },
  png: { mime: "image/png", signature: "\x89PNG\r\n" },
};

export const ACCEPT = Object.keys(TYPES).map((extension) => `.${extension}`).join(",");
export const FILE_HELP = "PDF, DOCX, PPTX, JPG or PNG, up to 50 MB";

export const extensionOf = (name: string) => /\.([^.]+)$/.exec(name)?.[1].toLowerCase() ?? "";
export const mimeOf = (name: string): string | undefined => TYPES[extensionOf(name)]?.mime;
export const canPreview = (name: string) => ["pdf", "jpg", "jpeg", "png"].includes(extensionOf(name));

/** Why a chosen file cannot be uploaded, or null if it can. */
export function fileProblem(file: { name: string; size: number }): string | null {
  if (!mimeOf(file.name)) return `This file type is not allowed. Use ${FILE_HELP}.`;
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_FILE_SIZE) return "This file is larger than 50 MB.";
  return null;
}

/** Checks the first bytes, so a renamed program is not accepted as a PDF. */
export function contentMatchesName(name: string, start: Uint8Array): boolean {
  const type = TYPES[extensionOf(name)];
  if (!type) return false;
  const text = Array.from(start.subarray(0, 1024), (byte) => String.fromCharCode(byte)).join("");
  // A PDF may have a few bytes before its header. The others start right away.
  return extensionOf(name) === "pdf" ? text.includes(type.signature) : text.startsWith(type.signature);
}

/** A download name the database accepts: no slashes or control characters, 160 characters at most. */
export function cleanFileName(name: string): string {
  const extension = extensionOf(name);
  const base = name.slice(0, -(extension.length + 1)).replace(/[/\\\p{Cc}]+/gu, " ").trim().slice(0, 150);
  return `${base || "note"}.${extension}`;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
