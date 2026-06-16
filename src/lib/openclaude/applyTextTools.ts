import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { basename, dirname, isAbsolute, join, relative } from "path";

export function resolveToolFilePath(
  raw: string,
  workspaceDir: string
): { full: string; rel: string } {
  let full: string;

  if (!raw || raw.includes("..")) {
    full = join(workspaceDir, basename(raw || "index.html"));
  } else if (raw.startsWith(workspaceDir)) {
    full = raw;
  } else if (isAbsolute(raw)) {
    const rel = raw.match(
      /(?:^|\/)((?:preview\/[^/]+|App\/[^/]+|css\/[^/]+|js\/[^/]+|index\.html|[^/]+\.swift).*)$/
    )?.[1];
    full = join(workspaceDir, rel ?? basename(raw));
  } else {
    full = join(workspaceDir, raw.replace(/^\.\//, ""));
  }

  return {
    full,
    rel: relative(workspaceDir, full).replace(/\\/g, "/"),
  };
}

/** Execute Write/Edit parsed from DeepSeek text dumps (tools never ran via SDK). */
export function applyTextTool(
  name: string,
  input: Record<string, unknown>,
  workspaceDir: string
): string | undefined {
  const rawPath = input.file_path ?? input.path;
  if (typeof rawPath !== "string") return undefined;

  const { full, rel } = resolveToolFilePath(rawPath, workspaceDir);

  if (name === "Write") {
    const content = input.content;
    if (typeof content !== "string") return undefined;
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content, "utf8");
    return rel;
  }

  if (name === "Edit") {
    const oldStr = input.old_string ?? input.oldString;
    const newStr = input.new_string ?? input.newString;
    if (typeof oldStr !== "string" || typeof newStr !== "string") {
      return undefined;
    }
    const existing = existsSync(full) ? readFileSync(full, "utf8") : "";
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(
      full,
      existing.includes(oldStr) ? existing.replace(oldStr, newStr) : existing + newStr,
      "utf8"
    );
    return rel;
  }

  return undefined;
}

export function applyTextTools(
  tools: { name: string; input: Record<string, unknown> }[],
  workspaceDir: string
): string[] {
  const written: string[] = [];
  for (const t of tools) {
    if (t.name !== "Write" && t.name !== "Edit") continue;
    const rel = applyTextTool(t.name, t.input, workspaceDir);
    if (rel) written.push(rel);
  }
  return written;
}
