import type { ProjectFiles } from "@/lib/project";

const FILE_HEADER =
  /\*\*([a-zA-Z0-9_./-]+\.(?:html|css|js|swift))\*\*\s*:?\s*\r?\n```(?:\w+)?\r?\n([\s\S]*?)```/gi;

/** Extract project files when the model dumps markdown instead of using Write tools. */
export function extractFilesFromMarkdown(text: string): ProjectFiles {
  const files: ProjectFiles = {};

  let m: RegExpExecArray | null;
  while ((m = FILE_HEADER.exec(text)) !== null) {
    files[m[1]] = m[2].trim();
  }

  if (Object.keys(files).length > 0) return files;

  // Alternate: "index.html:" before fence (no bold)
  const plainHeader =
    /(?:^|\n)([a-zA-Z0-9_./-]+\.(?:html|css|js|swift))\s*:\s*\r?\n```(?:\w+)?\r?\n([\s\S]*?)```/gi;
  while ((m = plainHeader.exec(text)) !== null) {
    if (!files[m[1]]) files[m[1]] = m[2].trim();
  }

  if (Object.keys(files).length > 0) return files;

  // Last resort: infer from fenced blocks by language / content
  const blocks = [...text.matchAll(/```(\w+)?\r?\n([\s\S]*?)```/g)];
  for (const block of blocks) {
    const lang = (block[1] ?? "").toLowerCase();
    const content = block[2].trim();
    if (!content) continue;

    if (
      (lang === "html" || content.includes("<!DOCTYPE") || content.includes("<html")) &&
      !files["index.html"] &&
      !files["preview/index.html"]
    ) {
      if (content.includes("viewport") && content.length < 8000) {
        files["preview/index.html"] = content;
      } else {
        files["index.html"] = content;
      }
    } else if (
      lang === "swift" ||
      (content.includes("import SwiftUI") || content.includes("struct ") && content.includes("View"))
    ) {
      if (!files["App/ContentView.swift"]) {
        files["App/ContentView.swift"] = content;
      }
    } else if (
      (lang === "css" || (content.includes("{") && content.includes(":"))) &&
      !files["css/styles.css"]
    ) {
      files["css/styles.css"] = content;
    } else if (
      (lang === "js" || lang === "javascript" || content.includes("document.")) &&
      !files["js/app.js"]
    ) {
      files["js/app.js"] = content;
    }
  }

  return files;
}

export function stripMarkdownFilesFromSummary(text: string): string {
  if (!text.trim()) return "";

  let out = text;
  out = out.replace(FILE_HEADER, "");
  out = out.replace(
    /(?:^|\n)[a-zA-Z0-9_./-]+\.(?:html|css|js|swift)\s*:\s*\r?\n```[\s\S]*?```/gi,
    ""
  );
  out = out.replace(/```[\s\S]*?```/g, "");
  out = out.replace(/\n{3,}/g, "\n\n").trim();

  // Keep only the last meaningful sentence if preamble is long
  const lines = out.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length > 3) {
    const short = lines.filter((l) => l.length < 200 && !l.startsWith("**"));
    if (short.length) return short.slice(-2).join(" ");
  }

  return out;
}
